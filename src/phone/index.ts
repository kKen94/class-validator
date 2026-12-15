// The phone number check has an entry of its own because it needs libphonenumber-js, an optional peer dependency:
// only the applications that import @kken94/class-validator/phone install and load it.
export { IS_PHONE_NUMBER, IsPhoneNumber, isPhoneNumber } from './decorators/is-phone-number.decorator.js';
