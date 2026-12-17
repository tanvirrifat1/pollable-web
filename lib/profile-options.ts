// Choices match the backend's CustomUser.GENDER_CHOICES / ETHNICITY_CHOICES (value → label).

export const GENDER_CHOICES = {
  male: "Male",
  female: "Female",
  non_binary: "Non-binary",
  prefer_not_to_say: "Prefer not to say",
} as const;

export const ETHNICITY_CHOICES = {
  asian: "Asian",
  black_or_african_american: "Black or African American",
  hispanic_or_latino: "Hispanic or Latino",
  white: "White",
  native_american: "Native American",
  pacific_islander: "Pacific Islander",
  two_or_more_races: "Two or more races",
  prefer_not_to_say: "Prefer not to say",
} as const;

export const GENDERS: string[] = Object.values(GENDER_CHOICES);
export const ETHNICITIES: string[] = Object.values(ETHNICITY_CHOICES);

/** Label shown in a select for an API value ("" when unknown or empty). */
export const choiceLabel = (choices: Record<string, string>, value: string | null | undefined) => (value && choices[value]) || "";
/** API value for a label picked in a select ("" when none). */
export const choiceValue = (choices: Record<string, string>, label: string) => Object.keys(choices).find((k) => choices[k] === label) ?? "";
