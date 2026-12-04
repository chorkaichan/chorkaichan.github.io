// Prism (refractor) grammar for Quint, the specification language. Prism has no Quint grammar of
// its own, so ```quint code blocks would otherwise stay unhighlighted.
export default function quint(Prism) {
  Prism.languages.quint = {
    comment: [
      { pattern: /\/\*[\s\S]*?\*\//, greedy: true },
      { pattern: /\/\/.*/, greedy: true },
    ],
    string: { pattern: /"(?:\\.|[^"\\\r\n])*"/, greedy: true },
    keyword:
      /\b(?:action|all|and|any|as|assume|const|def|else|export|from|if|iff|implies|import|match|module|nondet|not|or|pure|run|temporal|type|val|var)\b/,
    boolean: /\b(?:false|true)\b/,
    constant: /\b[A-Z][A-Z0-9_]+\b/,
    'class-name': /\b[A-Z]\w*\b/,
    function: /\b[a-z_]\w*(?=\s*\()/,
    number: /\b\d+\b/,
    operator: /=>|->|==|!=|<=|>=|\.\.\.|'|[=<>+\-*/%]/,
    punctuation: /[{}[\]();,.:]/,
  }
}
quint.displayName = 'quint'
quint.aliases = ['qnt']
