export default {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    'selector-class-pattern': null, // BEM: block__element--modifier
    'no-descending-specificity': null,
    'declaration-empty-line-before': null,
    'scss/dollar-variable-empty-line-before': null,
  },
}
