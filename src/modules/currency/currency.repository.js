const CurrencyRate = require("../../models/CurrencyRate");
const ShippingRate = require("../../models/ShippingRate");

const { getPrimaryCurrency } = require("../shipping/shipping.service");

async function findRates() {
  const base = await getPrimaryCurrency();
  if (!base) return null;
  return CurrencyRate.findOne({ key: base }).lean();
}

async function findConfiguredCurrencies() {
  const base = await getPrimaryCurrency();
  const currencies = await ShippingRate.distinct("currency", {
    isActive: true
  });

  return [
    ...new Set([
      ...(base ? [base] : []),
      ...currencies
        .map(currency => String(currency).trim().toUpperCase())
        .filter(currency => /^[A-Z]{3}$/.test(currency))
    ])
  ];
}

async function saveRates(data) {
  const base = await getPrimaryCurrency();
  if (!base || data.baseCurrency !== base) throw new Error("Invalid rate base");
  return CurrencyRate.findOneAndUpdate(
    { key: base },
    {
      $set: {
        baseCurrency: base,
        rates: data.rates,
        rateDate: data.rateDate,
        fetchedAt: new Date(),
        provider: "Frankfurter"
      },
      $setOnInsert: {
        key: base
      }
    },
    {
      new: true,
      upsert: true,
      setDefaultsOnInsert: true
    }
  ).lean();
}

module.exports = {
  findRates,
  findConfiguredCurrencies,
  saveRates
};