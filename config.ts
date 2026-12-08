const environment = (process.env.NODE_ENV as "dev" | "test" | "prod") || "dev";
const config = {
  dev: {
    db: "mongodb://localhost/test_tarmoqda",
    logLevel: "debug",
    origin: [
      "http://localhost:5501",
      "http://localhost:5502",
      "http://localhost:5503",
      "https://tarmoqda.uz",
      "https://markaz.tarmoqda.uz",
      "https://biz.tarmoqda.uz",
    ],
  },
  test: {
    db: "mongodb://localhost/test_tarmoqda",
    logLevel: "warn",
    origin: [
      "http://localhost:5501",
      "http://localhost:5502",
      "http://localhost:5503",
    ],
  },
  prod: {
    db: process.env.DB || "mongodb://localhost/tarmoqda",
    logLevel: "error",
    origin: [
      "https://tarmoqda.uz",
      "https://markaz.tarmoqda.uz",
      "https://biz.tarmoqda.uz",
    ],
  },
};

export default config[environment];
