import type { OxlintRuleGroupBuilder } from "../types.ts";

const jsdoc: OxlintRuleGroupBuilder = () => {
  return {
    name: "JSDoc Rules",
    plugin: "jsdoc",
    description:
      "Rules ported from `eslint-plugin-jsdoc` to make sure code documentation looks good and conforms to best practices",
    correctness: {
      "jsdoc/check-tag-names": {
        settings: ["error", { definedTags: [], jsxTags: false, typed: true }],
      },
    },
    suspicious: {
      // None as of oxlint 1.82.0
    },
    restriction: {
      "jsdoc/check-access": {
        settings: "error",
      },
      "jsdoc/empty-tags": {
        settings: ["error", { tags: [] }],
      },
    },
    perf: {
      // None as of oxlint 1.82.0
    },
    pedantic: {
      "jsdoc/require-param": {
        settings: [
          "error",
          {
            checkConstructors: true,
            checkDestructured: true,
            checkDestructuredRoots: true,
            checkGetters: false,
            checkRestProperty: false,
            checkSetters: false,
            checkTypesPattern: "^(?:[oO]bject|[aA]rray|PlainObject|Generic(?:Object|Array))$",
            exemptedBy: ["inheritdoc"],
            ignoreWhenAllParamsMissing: false,
            interfaceExemptsParamsCheck: true,
            useDefaultObjectProperties: false,
          },
        ],
      },
      "jsdoc/require-param-description": {
        settings: [
          "error",
          { defaultDestructuredRootDescription: "The root object", setDefaultDestructuredRootDescription: false },
        ],
      },
      "jsdoc/require-param-name": {
        settings: "error",
      },
      "jsdoc/require-returns": {
        settings: [
          "error",
          {
            checkConstructors: false,
            checkGetters: true,
            exemptedBy: ["inheritdoc"],
            forceRequireReturn: false,
            forceReturnsWithAsync: false,
          },
        ],
      },
      "jsdoc/require-returns-description": {
        settings: "error",
      },
      "jsdoc/require-throws-type": {
        settings: "error",
      },
    },
    style: {
      "jsdoc/no-bad-blocks": {
        settings: [
          "error",
          {
            ignore: [
              "ts-check",
              "ts-expect-error",
              "ts-ignore",
              "ts-nocheck",
              "license",
              "license-end",
              "licstart",
              "licend",
              "source",
              "__PURE__",
              "__NO_SIDE_EFFECTS__",
              "vite-ignore",
            ],
            preventAllMultiAsteriskBlocks: false,
          },
        ],
      },
      "jsdoc/no-blank-blocks": {
        settings: ["error", { enableFixer: true }],
      },
      "jsdoc/require-asterisk-prefix": {
        settings: ["error", "always"],
      },
      "jsdoc/require-hyphen-before-param-description": {
        settings: ["error", "always"],
      },
      "jsdoc/require-template-description": {
        settings: "error",
      },
      "jsdoc/require-throws-description": {
        settings: "error",
      },
      "jsdoc/require-yields-description": {
        settings: "error",
      },
    },
  };
};

export default jsdoc;
