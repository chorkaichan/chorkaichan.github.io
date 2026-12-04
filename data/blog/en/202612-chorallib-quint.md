---
title: 'Finding and Fixing Ticketing Bugs with Formal Specs: ChoralLib and Quint in Practice'
date: '2026-12-05'
tags: ['Dev Updates', 'ChoralLib']
draft: false
summary: 'I verified the ticket sales in ChoralLib with a formal specification written in Quint, and found and fixed bugs such as selling more tickets than capacity. This post covers how a formal spec finds bugs that are hard to catch with tests, and how I used the counterexamples to fix the code.'
---

## Introduction

[ChoralLib](https://ChoralLib.com) has made its ticket sales feature, which lets choirs and artists sell concert tickets from their official pages, available to the public.

Since the feature deals with money and inventory, starting the day after launch I wrote the behavior of ordering, refunds and check-in as a formal specification in [Quint](https://quint-lang.org/) and checked it. As it turned out, the very first model found a way to sell more tickets than the capacity, and the following week or so was spent finding and fixing bugs with the models and code reviews.

Rather than going through each bug in detail, I want to note down, for my own record, what the formal spec was actually good for, and how I went from the spec to fixes in the code.

## Why tests aren't enough

In ticket sales, holds, payments, hold expiry, refunds, check-ins and payouts to organizers are all triggered by separate requests and scheduled jobs. Payment results can arrive late through Stripe webhooks, and there is no fixed order in which any of this happens.

A test can only check "if things happen in this order, this is the result." It covers the orders the author thought of, but not the ones they didn't. Bugs in concurrent code usually aren't in any single function; they're in the order in which operations interleave. And those orders are hard to think of.

## What a formal spec is

A formal spec describes a system with three things:

- **State**: order statuses, ticket counts, how much time is left on a hold, and so on
- **Actions**: events that change the state (reserve, pay, a webhook arrives, time passes, etc.)
- **Properties**: things that should hold no matter what order the actions happen in (the number of valid tickets never exceeds capacity, etc.)

You leave out implementation details and only describe what can happen. This is called a model. A model checker follows every possible order of actions, explores every reachable state, and when a property breaks, returns the steps that led there as a counterexample.

![The three parts of a formal spec, and how a model checker returns a counterexample](/static/images/en/2026_12_05_01.png)

Quint is a specification language whose syntax is close to TypeScript, so it's relatively easy to read for people who write TypeScript every day. This time I wrote the models in Quint, translated them to TLA+, and explored them exhaustively with the TLC model checker.

Here is a heavily simplified version of ChoralLib's order model. It has a single ticket type and card payments only, and keeps just four actions: reserving, paying, applying the webhook and time passing. The real model is about 1,000 lines long.

```quint:tickets.qnt showLineNumbers
module tickets {
  // Switch between fixes
  const SYNC_RECHECKS_STOCK: bool

  pure val BUYERS = Set("b1", "b2")
  pure val CAPACITY = 2
  pure val HOLD = 2

  type Status = NoOrder | Pending | Paid | Expired
  type Order = {
    status: Status, qty: int, holdLeft: int, paid: bool
  }

  // State: each buyer's order
  var orders: str -> Order

  def held: int = BUYERS.fold(0, (sum, b) => {
    val o = orders.get(b)
    val holding = o.status == Paid
      or (o.status == Pending and o.holdLeft > 0)
    if (holding) sum + o.qty else sum
  })

  // Property: held and sold tickets never exceed capacity
  val capacityRespected: bool = held <= CAPACITY

  action init = orders' = BUYERS.mapBy(_ =>
    { status: NoOrder, qty: 0, holdLeft: 0, paid: false })

  // Action: reserve and hold tickets
  action reserve(b: str, q: int): bool = all {
    orders.get(b).status == NoOrder,
    CAPACITY - held >= q,
    orders' = orders.set(b,
      { status: Pending, qty: q, holdLeft: HOLD, paid: false }),
  }

  // Action: pay by card within the hold (no webhook yet)
  action pay(b: str): bool = {
    val o = orders.get(b)
    all {
      o.status == Pending, o.holdLeft > 0, not(o.paid),
      orders' = orders.set(b, { ...o, paid: true }),
    }
  }

  // Action: the webhook arrives; apply the payment
  action syncPayment(b: str): bool = {
    val o = orders.get(b)
    val canSell = o.holdLeft > 0
      or not(SYNC_RECHECKS_STOCK)
      or held + o.qty <= CAPACITY
    all {
      o.status == Pending, o.paid,
      orders' = orders.set(b,
        { ...o, status: if (canSell) Paid else Expired }),
    }
  }

  // Action: time passes and holds run down
  action timePasses = orders' = BUYERS.mapBy(b => {
    val o = orders.get(b)
    if (o.status == Pending and o.holdLeft > 0)
      { ...o, holdLeft: o.holdLeft - 1 }
    else o
  })

  action step = any {
    timePasses,
    nondet b = oneOf(BUYERS)
    nondet q = oneOf(1.to(2))
    any { reserve(b, q), pay(b), syncPayment(b) },
  }
}
```

`step` says that any one of the actions happens. The model checker repeats it to try every order in which the actions can happen. With the `SYNC_RECHECKS_STOCK` switch set to `false`, an exhaustive search finds the oversell counterexample described in the next section; with it set to `true`, it finds none.

## What the formal spec was good for

### It uncovers races between concurrent processes

On the first model, TLC quickly found a way to oversell:

1. Buyer 1 reserves a ticket and opens the checkout page
2. Buyer 1 pays by card. The webhook hasn't arrived yet
3. Time passes, buyer 1's hold expires, and the ticket goes back into stock
4. Buyer 2 reserves the returned ticket
5. Buyer 1's webhook arrives and the order becomes paid. Capacity is exceeded

![The steps of the oversell counterexample](/static/images/en/2026_12_05_02.png)

This race only happens when a payment, a hold expiring, another buyer's reservation and a late webhook overlap in exactly this order, and you won't find it by reading each operation on its own. In a feature where separately running processes such as orders, payments, webhooks and scheduled jobs all touch the same inventory, I don't think it's realistic for a person to enumerate every way they can overlap. Once it's written as a model, the model checker tries every possible order, so the search for races can be left to the machine. I think formal specs are especially well suited to concurrent processing like this.

### It makes you put what must hold into words

To write a model, you have to write properties, and writing properties brings the vague parts of the spec to the surface.

For example, if someone paid within the hold period but the webhook arrived late, after the hold expired, should the sale go through, or should the payment be refunded? It's an easy question to miss while writing code, but you can't avoid it when writing the property. That's a decision for a human, so I decided "sell it if the payment time was within the hold period and there is still stock," and put that into both the model and the code.

### Counterexamples turn straight into tests

A counterexample is a concrete sequence of "this happens, in this order," so it can be rewritten directly as a test that runs the implementation through the same steps. For example, I turned the oversell counterexample above into a test that sets up a ticket type with a capacity of 2, where buyer 1's hold on 2 tickets has expired and buyer 2 has since held those 2 tickets, and then applies buyer 1's payment using the implementation's function. When I ran it, the number of tickets held went over capacity to 4, confirming that the race found in the model also happens in the implementation. Since it's a bug with reproduction steps rather than a vague worry, deciding whether to fix it is quick.

### You can compare fixes in the model

There are usually several ways to fix a bug. I gave the model boolean settings (flags) that switch how the implementation behaves, such as "check the hold's expiry when applying a payment" or "re-check stock." Running an exhaustive search for each combination of flags shows, with counterexamples, which fixes make the properties hold and which break them, so you can compare candidate fixes without rewriting the implementation for each one.

For the late webhook, one option was to mark the order paid without re-checking stock. Trying it in the model produced another oversell counterexample, for the case where someone else bought the ticket after the hold had expired. So I went with the fix that marks the order paid only when stock is available.

![Comparing fixes for the late webhook with an exhaustive search of the model](/static/images/en/2026_12_05_03.png)

### It keeps fixed bugs fixed

The pre-fix implementations also stay in the model as combinations of flags. Every check confirms both that the properties hold for the current implementation and that they break for the pre-fix ones, and fails if either result is unexpected.

If someone later weakens the model or a property by accident, the properties will start holding for the pre-fix implementation too, and the check fails. In other words, every run confirms that the model can still find the bugs it found before.

## How I fixed the code based on the spec

For each bug, I followed roughly this flow:

![The flow for fixing the code based on the spec, in six steps: decide, transcribe, search, reproduce, fix and keep](/static/images/en/2026_12_05_04.png)

1. Decide what must not happen, as a property
2. Map the implementation's functions to the model's actions, and transcribe the implementation into the model
3. Run an exhaustive search and get a counterexample if a property breaks
4. Rewrite the counterexample as a test and check whether it also happens in the implementation
5. Put candidate fixes into the model and check whether the properties hold
6. Fix the implementation, and confirm that both the tests and the exhaustive search pass
7. Keep the pre-fix implementation in the model and keep confirming that the property breaks for it

### When a counterexample appears, decide what's wrong

A counterexample doesn't always mean the implementation is wrong. There are three possibilities: the property is right and the implementation doesn't satisfy it; the state in the counterexample is actually acceptable; or the model allows steps that can't happen in the implementation. Reproducing the counterexample in the implementation in step 4 is how you tell which.

For example, the check-in model produced a counterexample where, if staff scanned a ticket while it was being refunded, the buyer got in and also got their money back. Here I didn't relax the property "checked-in tickets are not refunded"; I fixed the implementation instead.

### Watch the granularity of the model

When a model says a property holds, that's only true for the orders the model can express. In the reservation model, I had first combined everything from "check stock" to "retry the reservation" into a single action, so the model couldn't express a race where another operation cuts in between. Actions need to match units that really can't be interrupted in the implementation.

## Combining models and reviews

Even when the properties hold in a model, it can't find failures the model doesn't include. So I also ran adversarial reviews of the implementation again and again, looking for failure paths the models didn't express. In total, dozens of bugs turned up. Only some came from model counterexamples; most were found in review.

I added the failure paths found in review to the models wherever possible. In the end there were six models, covering orders, reservations, check-ins, resuming interrupted refunds, refunds vs. payouts, and event cancellation. Bugs the models can't express were checked with tests, and I have accepted some of what was found as risks.

## Limitations

Exhaustive search only covers a small scope. The order model is checked with 3 buyers, 2 ticket types and an event capacity of 3. Adding more buyers or ticket types makes the number of states grow rapidly, and the search no longer finishes in a reasonable time. A bug that doesn't show up in a small scope may still happen in a larger one.

Also, the model is written by reading the implementation, so if it's transcribed wrong, bugs in that gap stay invisible. I see formal specs not as a replacement for tests, but as one more tool for finding the kind of bugs tests have trouble with.

## Agents and formal methods

This time, most of the hands-on work, such as writing the models, turning counterexamples into tests, trying fixes and reviewing the implementation, was done by the cats of Agent Cats (Claude Code agents), which I introduced in a [previous post](/en/blog/202611-agent-cats). I handled the decisions and reviews, such as which properties must hold and whether to fix the spec or the code when a counterexample appeared.

I think the effort involved has been one of the reasons formal methods haven't caught on. Now that agents can do the hands-on work and humans can focus on deciding what must hold, formal methods feel a lot more within reach.
