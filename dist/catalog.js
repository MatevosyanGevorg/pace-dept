// Prices in USD and EU size availability are illustrative for this portfolio store.
window.productThumbnail = function (imagePath) {
  const filenameAt = imagePath.lastIndexOf("/") + 1;
  return imagePath.slice(0,filenameAt) + "thumb/" + imagePath.slice(filenameAt);
};
window.CATALOG = [
  {
    id: "air-max-90",
    name: "Nike Air Max 90",
    category: "lifestyle",
    price: 135,
    description: "Беговой силуэт 1990 года с характерным окном Air в пятке. Слои на боковинах и вафельный рисунок подошвы сохранили облик оригинальной пары.",
    variants: [
      {
        id: "bright-crimson",
        name: "Bright Crimson",
        color: "#ff4c44",
        sku: "JF2382-100",
        images: [
          "assets/products/air-max-90/bright-crimson/profile.webp",
          "assets/products/air-max-90/bright-crimson/pair.webp",
          "assets/products/air-max-90/bright-crimson/top.webp",
          "assets/products/air-max-90/bright-crimson/heel.webp",
          "assets/products/air-max-90/bright-crimson/detail.webp",
          "assets/products/air-max-90/bright-crimson/sole.webp",
          "assets/products/air-max-90/bright-crimson/medial.webp",
          "assets/products/air-max-90/bright-crimson/air-window.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха", "Подошва", "Внутренняя сторона", "Окно Max Air"],
        sizes: [39, 40, 40.5, 41, 42, 42.5, 43, 44, 45]
      },
      {
        id: "neon-yellow",
        name: "Neon Yellow",
        color: "#c3db4d",
        sku: "IQ0289-010",
        images: [
          "assets/products/air-max-90/neon-yellow/profile.webp",
          "assets/products/air-max-90/neon-yellow/pair.webp",
          "assets/products/air-max-90/neon-yellow/top.webp",
          "assets/products/air-max-90/neon-yellow/heel.webp",
          "assets/products/air-max-90/neon-yellow/detail.webp",
          "assets/products/air-max-90/neon-yellow/sole.webp",
          "assets/products/air-max-90/neon-yellow/medial.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха", "Подошва", "Внутренняя сторона"],
        sizes: [40, 41, 42, 42.5, 43, 44, 44.5]
      }
    ]
  },
  {
    id: "pegasus-41",
    name: "Nike Pegasus 41",
    category: "running",
    price: 140,
    description: "Для повседневных пробежек по асфальту. Внутри подошвы из пены ReactX две вставки Air Zoom — под пяткой и передней частью стопы. Верх собран из дышащей сетки.",
    variants: [
      {
        id: "volt-ice",
        name: "Volt Ice",
        color: "#c3e987",
        sku: "FD2722-120",
        images: [
          "assets/products/pegasus-41/volt-ice/profile.webp",
          "assets/products/pegasus-41/volt-ice/pair.webp",
          "assets/products/pegasus-41/volt-ice/top.webp",
          "assets/products/pegasus-41/volt-ice/heel.webp",
          "assets/products/pegasus-41/volt-ice/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [39, 40, 40.5, 41, 42, 43, 44, 44.5, 45]
      },
      {
        id: "topaz-gold",
        name: "Topaz Gold",
        color: "#be8a3a",
        sku: "FD2722-016",
        images: [
          "assets/products/pegasus-41/topaz-gold/profile.webp",
          "assets/products/pegasus-41/topaz-gold/pair.webp",
          "assets/products/pegasus-41/topaz-gold/top.webp",
          "assets/products/pegasus-41/topaz-gold/heel.webp",
          "assets/products/pegasus-41/topaz-gold/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [40, 41, 42, 42.5, 43, 44, 45]
      }
    ]
  },
  {
    id: "dunk-low-retro",
    name: "Nike Dunk Low Retro",
    category: "lifestyle",
    price: 115,
    description: "Низкие кеды с контрастными панелями и перфорацией на носке. На резиновой подошве виден круговой рисунок, доставшийся Dunk от баскетбольного паркета.",
    variants: [
      {
        id: "hyper-royal",
        name: "Hyper Royal",
        color: "#285ec8",
        sku: "HF5441-112",
        images: [
          "assets/products/dunk-low-retro/hyper-royal/profile.webp",
          "assets/products/dunk-low-retro/hyper-royal/pair.webp",
          "assets/products/dunk-low-retro/hyper-royal/top.webp",
          "assets/products/dunk-low-retro/hyper-royal/heel.webp",
          "assets/products/dunk-low-retro/hyper-royal/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [39, 40, 41, 42, 42.5, 43, 44, 45]
      },
      {
        id: "metallic-silver",
        name: "Metallic Silver",
        color: "#a8aaad",
        sku: "IM4413-001",
        images: [
          "assets/products/dunk-low-retro/metallic-silver/profile.webp",
          "assets/products/dunk-low-retro/metallic-silver/pair.webp",
          "assets/products/dunk-low-retro/metallic-silver/top.webp",
          "assets/products/dunk-low-retro/metallic-silver/heel.webp",
          "assets/products/dunk-low-retro/metallic-silver/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [40, 40.5, 41, 42, 43, 44, 44.5]
      }
    ]
  },
  {
    id: "sb-zoom-pogo-plus",
    name: "Nike SB Zoom Pogo Plus",
    category: "skate",
    price: 90,
    description: "Низкие скейтовые кеды с вулканизированной подошвой. Высокая резиновая окантовка помогает контролировать доску, а вставка Zoom Air смягчает приземление.",
    variants: [
      {
        id: "persian-violet",
        name: "Persian Violet",
        color: "#7760bb",
        sku: "DV5469-003",
        images: [
          "assets/products/sb-zoom-pogo-plus/persian-violet/profile.webp",
          "assets/products/sb-zoom-pogo-plus/persian-violet/pair.webp",
          "assets/products/sb-zoom-pogo-plus/persian-violet/top.webp",
          "assets/products/sb-zoom-pogo-plus/persian-violet/heel.webp",
          "assets/products/sb-zoom-pogo-plus/persian-violet/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [36, 36.5, 37.5, 38, 38.5, 39, 40, 41, 42]
      },
      {
        id: "sky-brown",
        name: "Sky Brown · White & Sail",
        color: "#ded8c9",
        sku: "HF4085-100",
        images: [
          "assets/products/sb-zoom-pogo-plus/sky-brown/profile.webp",
          "assets/products/sb-zoom-pogo-plus/sky-brown/pair.webp",
          "assets/products/sb-zoom-pogo-plus/sky-brown/top.webp",
          "assets/products/sb-zoom-pogo-plus/sky-brown/heel.webp",
          "assets/products/sb-zoom-pogo-plus/sky-brown/sole.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Подошва"],
        sizes: [36, 37.5, 38, 38.5, 39, 40, 41, 42]
      }
    ]
  },
  {
    id: "vomero-18",
    name: "Nike Vomero 18",
    category: "running",
    price: 155,
    description: "Беговая пара с высокой двухслойной подошвой. Мягкая пена ZoomX расположена поверх упругой ReactX, а отдельные резиновые участки протектора работают при перекате с пятки на носок.",
    variants: [
      {
        id: "racer-blue",
        name: "Racer Blue",
        color: "#1b3262",
        sku: "HM6803-406",
        images: [
          "assets/products/vomero-18/racer-blue/profile.webp",
          "assets/products/vomero-18/racer-blue/pair.webp",
          "assets/products/vomero-18/racer-blue/top.webp",
          "assets/products/vomero-18/racer-blue/heel.webp",
          "assets/products/vomero-18/racer-blue/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [39, 40, 41, 42, 42.5, 43, 44, 45]
      },
      {
        id: "ice-blue",
        name: "Ice Blue",
        color: "#a8d2e2",
        sku: "IQ9406-411",
        images: [
          "assets/products/vomero-18/ice-blue/profile.webp",
          "assets/products/vomero-18/ice-blue/pair.webp",
          "assets/products/vomero-18/ice-blue/top.webp",
          "assets/products/vomero-18/ice-blue/heel.webp",
          "assets/products/vomero-18/ice-blue/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [40, 40.5, 41, 42, 43, 44, 44.5]
      }
    ]
  },
  {
    id: "lebron-nxxt-gen",
    name: "Nike LeBron NXXT Gen",
    category: "basketball",
    price: 170,
    description: "Баскетбольная модель Леброна Джеймса с сетчатым верхом и вставками Zoom Air под пяткой и передней частью стопы. Рисунок протектора отсылает к улицам Акрона, родного города Леброна.",
    variants: [
      {
        id: "wolf-grey",
        name: "Wolf Grey",
        color: "#65676c",
        sku: "DR8784-005",
        images: [
          "assets/products/lebron-nxxt-gen/wolf-grey/profile.webp",
          "assets/products/lebron-nxxt-gen/wolf-grey/pair.webp",
          "assets/products/lebron-nxxt-gen/wolf-grey/top.webp",
          "assets/products/lebron-nxxt-gen/wolf-grey/heel.webp",
          "assets/products/lebron-nxxt-gen/wolf-grey/detail.webp"
        ],
        imageLabels: ["Профиль", "Три четверти", "Вид сверху", "Пятка", "Деталь верха"],
        sizes: [40, 40.5, 41, 42, 42.5, 43, 44, 44.5, 45, 46]
      }
    ]
  }
];
