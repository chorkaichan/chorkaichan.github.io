// Source of an inline script that sets `locale` to the visitor's language, as detectLocale() in
// lib/i18n.js picks it: the language they chose on the site before, then the browser's languages.
// Pages without a locale in the URL run it in <head>, so they need no JavaScript file.
import { FALLBACK_LOCALE, LOCALES } from '@/lib/i18n'

export const detectLocaleScript = `var locales = ${JSON.stringify(LOCALES)}
var locale = null
try {
  locale = localStorage.getItem('preferred-locale')
} catch (e) {}
if (locales.indexOf(locale) < 0) {
  locale = null
  var languages =
    navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]
  for (var i = 0; i < languages.length && !locale; i++) {
    var base = (languages[i] || '').toLowerCase().split('-')[0]
    if (locales.indexOf(base) >= 0) locale = base
  }
}
locale = locale || ${JSON.stringify(FALLBACK_LOCALE)}`
