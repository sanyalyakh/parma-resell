export type ArenaLayout = {
  id: string;
  venueId: string | null;
  name: string;
  city: string;
  sectors: {
    id: string;
    position: "top" | "bottom" | "left" | "right";
  }[];
};

export const arenaLayouts: ArenaLayout[] = [
  {
    id: "molot",
    venueId: null,
    name: "УДС «Молот»",
    city: "Пермь",
    sectors: [
      { id: "A", position: "top" },
      { id: "B", position: "left" },
      { id: "C", position: "right" },
    ],
  },
  {
    id: "demo-arena",
    venueId: "deb65b58-e78b-4b6d-9d8f-eec655a3e6bc",
    name: "Demo arena",
    city: "Пермь",
    sectors: [
      { id: "A", position: "top" },
      { id: "B", position: "left" },
      { id: "C", position: "right" },
      { id: "D", position: "bottom" },
    ],
  },
];