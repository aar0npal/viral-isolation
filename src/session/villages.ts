/** What the village can wear. "By date" follows the calendar: pumpkins in October, snow in December. */
export const VILLAGES = { plain: "Plain", date: "By date", winter: "Snow", pumpkins: "Pumpkins" };
export type VillageLook = keyof typeof VILLAGES;
export const VILLAGE_LOOKS = Object.keys(VILLAGES) as VillageLook[];
