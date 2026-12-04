export type ArenaMapRegion = {
  id: string;
  label: string;
  zoneName: string;
  sectorCode: string;
  points: string;
  labelX: number;
  labelY: number;
  kind: "main" | "corner";
  appearance: "normal" | "sold" | "outline";
  fontSize: number;
};

export type ArenaMapBlock = {
  id: string;
  label: string;
  sectorCode: string;
  x: number;
  y: number;
  shape: string;
  rotation?: number;
};

export type ArenaMapSection = {
  id: string;
  compact?: boolean;
  blocks: ArenaMapBlock[];
};

export type ArenaMapRect = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ArenaLayout = {
  id: string;
  venueId: string | null;
  name: string;
  city: string;
  mapSections?: ArenaMapSection[];

  // Старое описание для совместимости
  sectors: {
    id: string;
    position: "top" | "bottom" | "left" | "right";
  }[];

  // Геометрия секторов в SVG
  mapRegions?: ArenaMapRegion[];

  // Штрихованные распроданные зоны
  soldAreas?: ArenaMapRect[];

  // Внутренние прямоугольные элементы схемы
  outlineAreas?: ArenaMapRect[];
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
      { id: "D", position: "bottom" },
    ],

    mapSections: [
      {
        id: "sector-a",
        blocks: [
          {
            id: "A-corner",
            label: "A",
            sectorCode: "A",
            x: 44,
            y: 32,
            shape: "M20 21 L43 0 L61 49 L50 58 Z",
          },
          {
            id: "A-main",
            label: "A",
            sectorCode: "Сектор A",
            x: 95,
            y: 24,
            shape: "M48 0 L133 0 L133 49 L65 49 Z",
          },
        ],
      },
      {
        id: "sector-b",
        blocks: [
          {
            id: "B-main",
            label: "B",
            sectorCode: "Сектор B",
            x: 175,
            y: 24,
            shape: "M136 0 L222 0 L205 49 L136 49 Z",
          },
          {
            id: "B-corner",
            label: "B",
            sectorCode: "B",
            x: 225,
            y: 32,
            shape: "M225 0 L250 20 L218 58 L208 50 Z",
          },
        ],
      },
      {
        id: "sector-c",
        blocks: [
          {
            id: "C1",
            label: "C1",
            sectorCode: "C1",
            x: 243,
            y: 50,
            shape: "M253 22 L270 49 L228 70 L220 60 Z",
          },
          {
            id: "C-main",
            label: "C",
            sectorCode: "Сектор C",
            x: 249,
            y: 99,
            shape: "M270 49 L270 150 L228 127 L228 70 Z",
          },
          {
            id: "C2",
            label: "C2",
            sectorCode: "C2",
            x: 243,
            y: 147,
            shape: "M228 127 L270 150 L254 175 L220 136 Z",
          },
        ],
      },
      {
        id: "sector-d",
        blocks: [
          {
            id: "D-corner",
            label: "D",
            sectorCode: "D",
            x: 227,
            y: 165,
            shape: "M219 138 L252 177 L226 197 L210 147 Z",
          },
          {
            id: "D-main",
            label: "D",
            sectorCode: "Сектор D",
            x: 176,
            y: 172,
            shape: "M136 147 L207 147 L223 197 L136 197 Z",
          },
        ],
      },
      {
        id: "sector-e",
        blocks: [
          {
            id: "E-main",
            label: "E",
            sectorCode: "Сектор E",
            x: 95,
            y: 172,
            shape: "M65 147 L133 147 L133 197 L48 197 Z",
          },
          {
            id: "E-corner",
            label: "E",
            sectorCode: "E",
            x: 44,
            y: 164,
            shape: "M51 137 L62 147 L45 197 L20 177 Z",
          },
        ],
      },
      {
        id: "sector-f",
        blocks: [
          {
            id: "F-main",
            label: "F",
            sectorCode: "Сектор F",
            x: 20,
            y: 98,
            shape: "M0 50 L40 70 L40 127 L0 147 Z",
          },
          {
            id: "F1",
            label: "F1",
            sectorCode: "F1",
            x: 26,
            y: 51,
            shape: "M0 50 L17 25 L48 60 L40 70 Z",
          },
          {
            id: "F2",
            label: "F2",
            sectorCode: "F2",
            x: 26,
            y: 146,
            shape: "M0 147 L40 127 L49 135 L17 175 Z",
          },
        ],
      },
      {
        id: "parter",
        compact: true,
        blocks: [
          {
            id: "central-parter",
            label: "",
            sectorCode: "Центральный партер",
            x: 135,
            y: 65,
            shape: "M65 55 L205 55 L205 75 L65 75 Z",
          },
          {
            id: "left-parter",
            label: "",
            sectorCode: "Левый партер",
            x: 55,
            y: 98.5,
            shape: "M45 77 L65 77 L65 120 L45 120 Z",
          },
          {
            id: "right-parter",
            label: "",
            sectorCode: "Правый партер",
            x: 215,
            y: 98,
            shape: "M205 77 L225 77 L225 120 L205 120 Z",
          },
          {
            id: "balcony",
            label: "",
            sectorCode: "Балкон",
            x: 280,
            y: 99.5,
            shape: "M275 150 L275 49 L285 49 L285 150 Z",
          },
          {
            id: "new-parter",
            label: "",
            sectorCode: "Новый партер",
            x: 135,
            y: 138,
            shape: "M80 133 L190 133 L190 143 L80 143 Z",
          },
          {
            id: "hollywood-right",
            label: "",
            sectorCode: "Голливуд правый",
            x: 146,
            y: 126.5,
            shape: "M136 123 L156 123 L156 130 L136 130 Z",
          },
          {
            id: "hollywood-left",
            label: "",
            sectorCode: "Голливуд левый",
            x: 123,
            y: 126.5,
            shape: "M113 123 L133 123 L133 130 L113 130 Z",
          },
          {
            id: "left-parter-vip",
            label: "",
            sectorCode: "Левый партер VIP",
            x: 70.5,
            y: 98.5,
            shape: "M68 80 L68 117 L73 117 L73 80 Z",
          },
          {
            id: "right-parter-vip",
            label: "",
            sectorCode: "Правый партер VIP",
            x: 200,
            y: 98.5,
            shape: "M198 80 L202 80 L202 117 L198 117 Z",
          },
        ],
      },
    ],
    
    mapRegions: [
      // Верхние сектора
      {
        id: "molot-a-corner",
        label: "A",
        zoneName: "Сектор A",
        sectorCode: "A-corner",
        points: "43,0 61,49 50,58 20,21",
        labelX: 44,
        labelY: 32,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-a-main",
        label: "Сектор A",
        zoneName: "Сектор A",
        sectorCode: "A",
        points: "48,0 133,0 133,49 65,49",
        labelX: 95,
        labelY: 24,
        kind: "main",
        appearance: "normal",
        fontSize: 4.2,
      },
      {
        id: "molot-b-main",
        label: "Сектор B",
        zoneName: "Сектор B",
        sectorCode: "B",
        points: "136,0 222,0 205,49 136,49",
        labelX: 175,
        labelY: 24,
        kind: "main",
        appearance: "normal",
        fontSize: 4.2,
      },
      {
        id: "molot-b-corner",
        label: "B",
        zoneName: "Сектор B",
        sectorCode: "B-corner",
        points: "225,0 250,20 218,58 208,50",
        labelX: 225,
        labelY: 32,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-c1",
        label: "C1",
        zoneName: "Сектор C",
        sectorCode: "C1",
        points: "253,22 270,49 228,70 220,60",
        labelX: 243,
        labelY: 50,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-c-main",
        label: "Сектор C",
        zoneName: "Сектор C",
        sectorCode: "C",
        points: "270,49 270,150 228,127 228,70",
        labelX: 249,
        labelY: 99,
        kind: "main",
        appearance: "normal",
        fontSize: 4.2,
      },
      {
        id: "molot-c2",
        label: "C2",
        zoneName: "Сектор C",
        sectorCode: "C2",
        points: "228,127 270,150 254,175 220,136",
        labelX: 243,
        labelY: 147,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-d-corner",
        label: "D",
        zoneName: "Сектор D",
        sectorCode: "D-corner",
        points: "219,138 252,177 226,197 210,147",
        labelX: 227,
        labelY: 165,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-d-main",
        label: "Сектор D",
        zoneName: "Сектор D",
        sectorCode: "D",
        points: "136,147 207,147 223,197 136,197",
        labelX: 176,
        labelY: 172,
        kind: "main",
        appearance: "normal",
        fontSize: 4.2,
      },
      {
        id: "molot-e-main",
        label: "Сектор E",
        zoneName: "Сектор E",
        sectorCode: "E",
        points: "65,147 133,147 133,197 48,197",
        labelX: 95,
        labelY: 172,
        kind: "main",
        appearance: "normal",
        fontSize: 4.2,
      },
      {
        id: "molot-e-corner",
        label: "E",
        zoneName: "Сектор E",
        sectorCode: "E-corner",
        points: "51,137 62,147 45,197 20,177",
        labelX: 44,
        labelY: 164,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-f2",
        label: "F2",
        zoneName: "Сектор F",
        sectorCode: "F2",
        points: "0,147 40,127 49,135 17,175",
        labelX: 26,
        labelY: 146,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },
      {
        id: "molot-f-main",
        label: "Сектор F",
        zoneName: "Сектор F",
        sectorCode: "F",
        points: "0,50 40,70 40,127 0,147",
        labelX: 20,
        labelY: 98,
        kind: "main",
        appearance: "normal",
        fontSize: 4.2,
      },
      {
        id: "molot-f1",
        label: "F1",
        zoneName: "Сектор F",
        sectorCode: "F1",
        points: "0,50 17,25 48,60 40,70",
        labelX: 26,
        labelY: 51,
        kind: "corner",
        appearance: "normal",
        fontSize: 3.8,
      },

      // Партер и дополнительные зоны
      {
        id: "molot-central-parter",
        label: "",
        zoneName: "Центральный партер",
        sectorCode: "central-parter",
        points: "65,55 205,55 205,75 65,75",
        labelX: 135,
        labelY: 65,
        kind: "corner",
        appearance: "outline",
        fontSize: 2.5,
      },
      {
        id: "molot-left-parter",
        label: "",
        zoneName: "Левый партер",
        sectorCode: "left-parter",
        points: "45,77 65,77 65,120 45,120",
        labelX: 55,
        labelY: 99,
        kind: "corner",
        appearance: "outline",
        fontSize: 2.5,
      },
      {
        id: "molot-right-parter",
        label: "",
        zoneName: "Правый партер",
        sectorCode: "right-parter",
        points: "205,77 225,77 225,120 205,120",
        labelX: 215,
        labelY: 99,
        kind: "corner",
        appearance: "outline",
        fontSize: 2.5,
      },
      {
        id: "molot-balcony",
        label: "",
        zoneName: "Балкон",
        sectorCode: "balcony",
        points: "275,49 285,49 285,150 275,150",
        labelX: 280,
        labelY: 99,
        kind: "corner",
        appearance: "sold",
        fontSize: 2.5,
      },
      {
        id: "molot-new-parter",
        label: "",
        zoneName: "Новый партер",
        sectorCode: "new-parter",
        points: "80,133 190,133 190,143 80,143",
        labelX: 135,
        labelY: 138,
        kind: "corner",
        appearance: "outline",
        fontSize: 2.5,
      },
      {
        id: "molot-hollywood-right",
        label: "",
        zoneName: "Голливуд правый",
        sectorCode: "hollywood-right",
        points: "136,123 156,123 156,130 136,130",
        labelX: 146,
        labelY: 126.5,
        kind: "corner",
        appearance: "sold",
        fontSize: 2,
      },
      {
        id: "molot-hollywood-left",
        label: "",
        zoneName: "Голливуд левый",
        sectorCode: "hollywood-left",
        points: "113,123 133,123 133,130 113,130",
        labelX: 123,
        labelY: 126.5,
        kind: "corner",
        appearance: "sold",
        fontSize: 2,
      },
      {
        id: "molot-left-parter-vip",
        label: "",
        zoneName: "Левый партер VIP",
        sectorCode: "left-parter-vip",
        points: "68,80 68,117 73,117 73,80",
        labelX: 70.5,
        labelY: 98.5,
        kind: "corner",
        appearance: "sold",
        fontSize: 2,
      },
      {
        id: "molot-right-parter-vip",
        label: "",
        zoneName: "Правый партер VIP",
        sectorCode: "right-parter-vip",
        points: "198,80 202,80 202,117 198,117",
        labelX: 200,
        labelY: 98.5,
        kind: "corner",
        appearance: "sold",
        fontSize: 2,
      },
    ],

    // Распроданные зоны со штриховкой
    soldAreas: [
      { id: "sold-top", x: 382, y: 326, width: 638, height: 92 },
      { id: "sold-left-inner", x: 395, y: 440, width: 25, height: 170 },
      { id: "sold-right-inner", x: 988, y: 440, width: 19, height: 170 },
      { id: "sold-right-block", x: 1020, y: 426, width: 92, height: 198 },
      { id: "sold-bottom-left", x: 600, y: 636, width: 93, height: 33 },
      { id: "sold-bottom-right", x: 705, y: 636, width: 93, height: 33 },
      { id: "sold-outer-right", x: 1339, y: 299, width: 47, height: 461 },
    ],

    // Незаштрихованные прямоугольные зоны
    outlineAreas: [
      { id: "inner-left", x: 290, y: 426, width: 92, height: 198 },
      { id: "inner-bottom", x: 450, y: 681, width: 502, height: 48 },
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