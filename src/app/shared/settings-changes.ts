/** How many of the settings are not as they were for a new bot. */
export const countChanged = <T extends object>(settings: T, defaults: Partial<T>): number =>
  (Object.keys(defaults) as (keyof T)[]).filter((name) => settings[name] !== defaults[name]).length;
