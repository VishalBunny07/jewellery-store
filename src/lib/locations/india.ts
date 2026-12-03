
import {
  City,
  State,
} from "country-state-city";

export const INDIA_COUNTRY_CODE = "IN";

export const indianStates = State.getStatesOfCountry(
  INDIA_COUNTRY_CODE
).sort((a, b) => a.name.localeCompare(b.name));

export function getCitiesByState(stateCode: string) {
  if (!stateCode) return [];

  return City.getCitiesOfState(
    INDIA_COUNTRY_CODE,
    stateCode
  ).sort((a, b) => a.name.localeCompare(b.name));
}
