---
title: 'Finding and Fixing Ticketing Bugs with Formal Specs: ChoralLib and Quint in Practice'
date: '2026-12-05'
tags: ['Dev Updates', 'ChoralLib', 'Quint', 'Formal Methods']
draft: false
summary: 'I verified the ticket sales in ChoralLib with a formal specification written in Quint, and found and fixed bugs such as selling more tickets than the venue holds. This post covers how a formal spec finds bugs that tests miss, and how I used the counterexamples to fix the code.'
---

## Introduction

ChoralLib opened ticket sales to the public on November 25, 2026. Choirs and artists can now sell concert tickets from their official pages.

Since the feature deals with money and inventory, I started writing a formal specification of ordering, refunds and check-in in [Quint](https://quint-lang.org/) the day after launch. As it turned out, the very first model found a way to sell more tickets than the capacity, and the following week or so was spent finding and fixing bugs with the models and code reviews.

Rather than going through each bug in detail, I want to write down what the formal spec was actually good for, and how I went from the spec to fixes in the code.

## Why tests aren't enough

In ticket sales, holds, payments, hold expiry, refunds, check-ins and payouts to organizers all happen from separate requests and scheduled jobs. Payment results can arrive late through Stripe webhooks, and there is no fixed order in which any of this happens.

A test can only check "if things happen in this order, this is the result." It covers the orders the author thought of, but not the ones they didn't. Bugs in concurrent code usually aren't in any single function; they're in the order in which operations interleave. And those orders are hard to think of.

## What a formal spec is

A formal spec describes a system with three things:

- **State**: order statuses, ticket counts, how much time is left on a hold, and so on
- **Actions**: events that change the state (reserve, pay, a webhook arrives, time passes, etc.)
- **Properties**: things that should hold no matter what order the actions happen in (the number of valid tickets never exceeds capacity, etc.)

You leave out implementation details like SQL and HTTP and only describe what can happen. This is called a model. A model checker follows every possible order of actions, explores every reachable state, and when a property breaks, returns the steps that led there as a counterexample.

Quint is a specification language whose syntax is close to TypeScript, so it's relatively easy to read for people who write TypeScript every day. This time I wrote the models in Quint, translated them to TLA+, and explored them exhaustively with the TLC model checker.

## What the formal spec was good for

### It finds orders no one would think of

On the first model, TLC quickly found a way to oversell:

1. Buyer 1 reserves a ticket and opens the checkout page
2. Buyer 1 pays by card. The webhook hasn't arrived yet
3. Time passes, buyer 1's hold expires, and the ticket goes back into stock
4. Buyer 2 reserves the returned ticket
5. Buyer 1's webhook arrives and the order becomes paid. Capacity is exceeded

Counting the steps where time passes, that's 9 steps in total. Honestly, it's hard for someone writing tests to come up with this order, but a model checker doesn't need to come up with anything. It tries every order.

### It forces you to put the rules into words

To write a model, you have to write properties, and writing properties brings the vague parts of the spec to the surface.

For example, if someone paid within the hold period but the webhook arrived late, after the hold expired, should the order be sold or refunded? It's an easy question to miss while writing code, but you can't avoid it when writing the property. That's a decision for a human, so I decided "sell it if the payment time was within the hold and there is still stock," and put that into both the model and the code.

### Counterexamples turn straight into tests

A counterexample is a concrete sequence of "this happens, in this order," so it can be rewritten directly as a test that calls the implementation's functions in sequence. Running the oversell counterexample against the real code, a ticket type with a capacity of 2 ended up with 4 tickets held. Since it's a bug with reproduction steps rather than a vague worry, deciding whether to fix it is quick.

### You can compare fixes in the model

There are usually several ways to fix a bug. In the model, you can switch between fixes with flags and check whether each one keeps the properties.

For the late webhook, one option was to mark the order paid without re-checking stock. Trying it in the model produced another oversell counterexample, for the case where someone else bought the ticket while the hold was expired. So I went with the fix that marks the order paid only when stock is available.

### It keeps fixed bugs fixed

The pre-fix implementations also stay in the model as combinations of flags. Every check confirms both that the properties hold for the current implementation and that they break for the pre-fix ones, and fails if either result is unexpected.

If someone later weakens the model or a property by accident, the properties will start holding for the pre-fix implementation too, and the check fails. In other words, every run confirms that the model can still find the bugs it found before.

## From the spec to the code

For each bug, I followed roughly this flow:

1. Decide what must not happen, as a property
2. Map the implementation's functions to the model's actions, and transcribe the implementation into the model
3. Run an exhaustive search and get a counterexample if a property breaks
4. Rewrite the counterexample as a test and check whether it also happens in the implementation
5. Put candidate fixes into the model and check whether the properties hold
6. Fix the implementation, and confirm that both the tests and the exhaustive search pass
7. Keep the pre-fix implementation in the model and keep confirming that the property breaks for it

### When a counterexample appears, decide what's wrong

A counterexample doesn't always mean the implementation is wrong. Either the property is right and the implementation doesn't keep it, or the state in the counterexample is actually fine, or the model allows steps that can't happen in the implementation. Reproducing the counterexample in the implementation in step 4 is how you tell which.

For example, the check-in model produced a counterexample where, if staff scanned a ticket while it was being refunded, the buyer got in and also got their money back. Here I didn't relax the property "checked-in tickets are not refunded"; I fixed the implementation instead.

### Watch the granularity of the model

When a model says a property holds, that's only true for the orders the model can express. In the reservation model, I had first combined everything from "check stock" to "put it back" into a single action, so the model couldn't express a race where another operation cuts in between. Actions need to match units that really can't be interrupted in the implementation.

## Patterns in the fixes

As I kept fixing things, I noticed a few recurring patterns. I think they apply generally to concurrent code and to working with external services.

- Close the gap between checking and writing. When a refund and an organizer payout overlapped, the organizer's balance could go negative. I combined the check and the write into a single conditional write to the database, so the second one fails the condition.
- Do irreversible operations last. A Stripe refund can't be undone once created, so I changed the order to mark tickets refunded in the database first, and then ask Stripe to refund only what succeeded.
- Write down what you're about to do before calling an external service. That way, if processing stops halfway, a scheduled job can take over the refund and finish it. When I modeled this handover too, it found a new counterexample where the original, stalled process resumed later, and that was fixed as well.
- Don't assume an unknown result is a failure. Even on a dropped connection or a timeout, Stripe may have already done the work. I changed the code to roll back only on errors that definitely mean "rejected," and put both kinds of failure into the model separately.
- Make the same write arriving twice give the same result. There was a bug where the write succeeded but the reply was lost, and a retry created a second set of tickets for the order.

## Combining models and reviews

Even when a model keeps its properties, it can't find failures it doesn't include. So I also ran adversarial reviews of the implementation, up to a sixth round, looking for failure paths the models didn't express. In total they found dozens of bugs. Only some of them came from model counterexamples; most were found in review.

I added the failure paths found in review to the models wherever possible (retries after lost replies, errors with unknown results, scheduled jobs running concurrently, and so on). In the end there were six models, covering orders, reservations, check-ins, refund handover, refunds vs. payouts, and event cancellation, and the check now exhaustively explores 103 combinations. On the other hand, bugs that only change an outcome without changing state transitions, such as whether a confirmation email is sent, were left out of the models and checked with tests.

Most of what was found has been fixed, but some were accepted as risks and deliberately left as they are.

## Limitations

Exhaustive search only covers a small scope. The order model is checked with 3 buyers, 2 ticket types and an event capacity of 3. How you represent state also matters: when the model held timestamps directly, the search went past 190 million states and didn't finish in 10 minutes. After switching to tracking the remaining time on each hold, it finally finished in 18 seconds with about 5 million states.

Also, the model is written by reading the implementation, so if it's transcribed wrong, bugs in that gap stay invisible. I see formal specs not as a replacement for tests, but as one more tool for finding the kind of bugs tests have trouble with.

## Agents and formal methods

This time, most of the hands-on work, such as writing the models, turning counterexamples into tests, trying fixes and reviewing the implementation, was done by the cats of [Agent Cats](/en/blog/202611-agent-cats) (Claude Code agents). I handled the decisions and reviews, such as which properties to keep and whether to fix the spec or the code when a counterexample appeared.

I think the effort involved has been one of the reasons formal methods haven't caught on. Now that agents can do the hands-on work and humans can focus on deciding what must hold, formal methods feel a lot more within reach.

## Conclusion

The first concert that will use ticket scanning at the door is expected on December 13. Ahead of that, the adversarial review of check-in has also gone through six rounds.
