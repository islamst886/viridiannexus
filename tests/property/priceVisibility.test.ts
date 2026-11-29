import { describe, it, expect } from 'vitest';
import {
  formatPropertyPrice,
  isParkingPriceVisibleOnWebsite,
  isUnitPriceVisibleOnWebsite,
} from '../../src/utils/propertyFormatting';
import { mapPropertyFromDB, mapPropertyToDB } from '../../src/utils/mappers';
import type { PropertyDBRow } from '../../src/types';

describe('Property Price Website Visibility Controls', () => {
  describe('Visibility predicate helpers', () => {
    it('defaults both unit and parking price visibility to false when omitted or false', () => {
      expect(isUnitPriceVisibleOnWebsite(undefined)).toBe(false);
      expect(isUnitPriceVisibleOnWebsite(null)).toBe(false);
      expect(isUnitPriceVisibleOnWebsite({})).toBe(false);
      expect(isUnitPriceVisibleOnWebsite({ showUnitPrice: false })).toBe(false);

      expect(isParkingPriceVisibleOnWebsite(undefined)).toBe(false);
      expect(isParkingPriceVisibleOnWebsite(null)).toBe(false);
      expect(isParkingPriceVisibleOnWebsite({})).toBe(false);
      expect(isParkingPriceVisibleOnWebsite({ showParkingPrice: false })).toBe(false);
    });

    it('returns true only when explicitly enabled', () => {
      expect(isUnitPriceVisibleOnWebsite({ showUnitPrice: true })).toBe(true);
      expect(isParkingPriceVisibleOnWebsite({ showParkingPrice: true })).toBe(true);
    });
  });

  describe('formatPropertyPrice()', () => {
    it('returns "Price on Request" when showUnitPrice is omitted or false even with stored unit prices', () => {
      const hiddenImplicit = formatPropertyPrice({
        price: '35000000',
        availableUnits: [{ name: 'UT-1', size: '2705', price: '35000000' }],
      });
      const hiddenExplicit = formatPropertyPrice({
        showUnitPrice: false,
        price: '35000000',
        availableUnits: [
          { name: 'UT-1', size: '2705', price: '30000000' },
          { name: 'UT-2', size: '3100', price: '38000000' },
        ],
      });

      expect(hiddenImplicit).toBe('Price on Request');
      expect(hiddenExplicit).toBe('Price on Request');
    });

    it('displays a single formatted price when showUnitPrice is true and one unique price exists', () => {
      const formatted = formatPropertyPrice({
        showUnitPrice: true,
        availableUnits: [{ name: 'UT-1', size: '2705', price: '35000000' }],
      });

      expect(formatted).toBe('৳\u00A03.50\u00A0Cr');
    });

    it('displays "Starts from ..." when showUnitPrice is true and multiple unit prices exist', () => {
      const formatted = formatPropertyPrice({
        showUnitPrice: true,
        availableUnits: [
          { name: 'UT-1', size: '2400', price: '30000000' },
          { name: 'UT-2', size: '3100', price: '38000000' },
        ],
      });

      expect(formatted).toBe('Starts from ৳\u00A03\u00A0Cr');
    });
  });

  describe('Supabase DB mapping & admin booking preservation', () => {
    it('defaults showUnitPrice and showParkingPrice to false when DB columns are missing or null', () => {
      const legacyRow: PropertyDBRow = {
        id: 'jolshiri-heights',
        name: 'Jolshiri Heights',
        location: 'Sector 15, Jolshiri',
        parking_price: '3000000',
        available_units: [
          { name: 'UT-1', size: '2705', beds: 4, baths: 4, balconies: 3, price: '35000000' },
        ],
      };

      const mapped = mapPropertyFromDB(legacyRow);
      expect(mapped.showUnitPrice).toBe(false);
      expect(mapped.showParkingPrice).toBe(false);
      expect(mapped.parkingPrice).toBe('3000000');
      expect(mapped.availableUnits[0].price).toBe('35000000');
    });

    it('maps true visibility flags from DB accurately', () => {
      const rowWithTogglesOn: PropertyDBRow = {
        id: 'sapphire-res',
        name: 'Sapphire Residences',
        location: 'Gulshan 2',
        show_unit_price: true,
        show_parking_price: true,
      };

      const mapped = mapPropertyFromDB(rowWithTogglesOn);
      expect(mapped.showUnitPrice).toBe(true);
      expect(mapped.showParkingPrice).toBe(true);
    });

    it('serializes visibility flags while preserving stored prices for admin booking calculations', () => {
      const payload = mapPropertyToDB({
        id: 'sapphire-res',
        name: 'Sapphire Residences',
        location: 'Gulshan 2',
        parkingPrice: '3000000',
        showUnitPrice: false,
        showParkingPrice: false,
        availableUnits: [
          { name: 'UT-1', size: '2705', beds: 4, baths: 4, balconies: 3, price: '35000000' },
        ],
      });

      expect(payload.show_unit_price).toBe(false);
      expect(payload.show_parking_price).toBe(false);
      expect(payload.parking_price).toBe('3000000');
      expect((payload.available_units as Array<{ price: string }>)[0].price).toBe('35000000');
    });
  });
});
