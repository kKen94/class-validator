// @ts-check
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import jest from 'eslint-plugin-jest';

export default defineConfig(
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
  },
  {
    // These public types keep any where they hand a value of the user's own shape to the user's code: the value and
    // the constraints a validator receives, the object and the value a condition receives, the context of a rule, the
    // value and the contexts an error carries, the items of an array that isArray narrows and that the ArrayUnique
    // identifier receives. With unknown, every validator, condition and error handler would need a cast.
    files: [
      'src/interfaces/validation-options.interface.ts',
      'src/decorators/array/array-unique.decorator.ts',
      'src/decorators/common/validate-if.decorator.ts',
      'src/decorators/typechecker/is-array.decorator.ts',
      'src/metadata/validation-metadata.ts',
      'src/interfaces/validation-arguments.interface.ts',
      'src/validation/validation-error.ts',
      'src/interfaces/validator-constraint.interface.ts',
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    // isObject keeps the type parameter it had in 0.15, so that calls passing one explicitly still compile.
    files: ['src/decorators/typechecker/is-object.decorator.ts'],
    rules: {
      '@typescript-eslint/no-unnecessary-type-parameters': 'off',
    },
  },
  {
    files: ['test/**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked, jest.configs['flat/recommended']],
    rules: {
      // The tests give the library loosely typed values, as its users do.
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    // The tests of the built-in checks assert through these helpers, which call expect on every value they validate.
    files: ['test/functional/validation-functions-and-decorators.spec.ts'],
    rules: {
      'jest/expect-expect': [
        'warn',
        { assertFunctionNames: ['expect', 'checkValidValues', 'checkInvalidValues', 'checkReturnedError'] },
      ],
    },
  }
);
