import { isPhoneNumber } from '../../src/phone';

describe('@IsPhoneNumber decorator implementation', () => {
  describe('isPhoneNumber validator', () => {
    it('should accept valid values', () => {
      expect(isPhoneNumber('+36 20 111 1111')).toBe(true);
      expect(isPhoneNumber('+36 20 111 1111', 'HU')).toBe(true);
      expect(isPhoneNumber('20 111 1111', 'HU')).toBe(true);
    });

    describe('should not accept invalid values', () => {
      it('xxx', () => {
        expect(isPhoneNumber('aaaaa', 'HU')).toBe(false);
        expect(isPhoneNumber('aaaa')).toBe(false);
      });

      it('when country code do not match number', () => {
        // US number with Hungarian locale
        expect(isPhoneNumber('+1 213 373 4253', 'HU')).toBe(false);
        // Hungarian number with US locale
        expect(isPhoneNumber('+36 20 111 1111', 'US')).toBe(false);
      });

      it('when number is invalid in given locale', () => {
        expect(isPhoneNumber('+36 00 111 1111', 'HU')).toBe(false);
      });

      it('when phone number length is incorrect', () => {
        expect(isPhoneNumber('+36 20 111 111', 'HU')).toBe(false);
      });

      it('when there are letters after or before the phone number', () => {
        expect(isPhoneNumber('abc +36 20 111 111', 'HU')).toBe(false);
        expect(isPhoneNumber('+36 20 111 111 abc', 'HU')).toBe(false);
      });
    });

    it('should not accept values with extra whitespace', () => {
      expect(isPhoneNumber('  +36 20 111 1111', 'HU')).toBe(false);
      expect(isPhoneNumber('+36 20 111 1111  ', 'HU')).toBe(false);
      expect(isPhoneNumber('  +36 20 111 1111', ['HU'])).toBe(false);
    });

    // The calling code +1 is that of 25 countries, of which a region names one.
    it('should accept a number of one country only for a region', () => {
      expect(isPhoneNumber('+1 213 373 4253', 'US')).toBe(true);
      expect(isPhoneNumber('+1 787 234 5678', 'US')).toBe(false);
      expect(isPhoneNumber('(787) 234-5678', 'US')).toBe(false);
    });

    describe('with a list of regions', () => {
      it('should accept a number with its calling code when its country is in the list', () => {
        expect(isPhoneNumber('+1 213 373 4253', ['US', 'PR'])).toBe(true);
        expect(isPhoneNumber('+1 787 234 5678', ['US', 'PR'])).toBe(true);
        expect(isPhoneNumber('+1 416 234 5678', ['US', 'PR'])).toBe(false);
        expect(isPhoneNumber('+39 347 123 4567', ['US', 'PR'])).toBe(false);
      });

      it('should accept a number without its calling code that is valid in any of the regions', () => {
        expect(isPhoneNumber('213 373 4253', ['US', 'PR'])).toBe(true);
        expect(isPhoneNumber('(787) 234-5678', ['US', 'PR'])).toBe(true);
        expect(isPhoneNumber('416 234 5678', ['US', 'PR'])).toBe(false);
        // Valid in the second region only.
        expect(isPhoneNumber('347 123 4567', ['CH', 'IT'])).toBe(true);
        expect(isPhoneNumber('347 123 4567', ['CH', 'HU'])).toBe(false);
        expect(isPhoneNumber('asdf', ['CH', 'IT'])).toBe(false);
      });

      it('should accept no number for an empty list', () => {
        expect(isPhoneNumber('+1 213 373 4253', [])).toBe(false);
      });
    });
  });
});
