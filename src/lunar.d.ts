declare module "lunar-javascript" {
  export class Lunar {
    static fromDate(date: Date): Lunar;
    getJieQi(): string;
    getFestivals(): string[];
    getOtherFestivals(): string[];
    getDayInChinese(): string;
    getMonthInChinese(): string;
    getDay(): number;
    getMonth(): number;
    getYearInGanZhi(): string;
    getYearShengXiao(): string;
  }
  export class Solar {
    static fromDate(date: Date): Solar;
    getFestivals(): string[];
  }
}
