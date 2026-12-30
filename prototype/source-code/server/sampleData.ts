import type { AgeGroup, EntryTime, SaleChannel, TicketType, VisitorItem } from '../shared/types.ts';

export interface SampleOrderRow {
  code: string;
  channel: SaleChannel;
  dayOffset: 0 | 1 | 2;
  time: EntryTime;
  visitors: VisitorItem[];
  totalEgp: number;
  usedAt: string | null;
}

export const EXPECTED_SAMPLE_RESULTS = {
  orders: 108,
  tickets: 262,
  onlinePercent: 32,
  under30PercentWhereKnown: 22,
  ageRecordedPercent: 91,
  incomeEgp: 4390,
  estimatedFeesEgp: 174,
  todayPlacesLeft: {
    '10:00': 29,
    '11:00': 16,
    '12:00': 22,
    '13:00': 31,
    '14:00': 0,
    '15:00': 38,
  } as Record<EntryTime, number>,
};

const RAW_SAMPLE_CSV = `code,channel,dayOffset,time,visitors,totalEgp,usedAt
ASLAWS,door,0,10:00,adult:30to59|adult:under30|adult:under30,60,10:08
ZHDC7H,door,0,10:00,student:60plus,10,10:07
6N36BU,online,0,10:00,adult:under30|adult:30to59|student:60plus,50,10:07
KQK3TD,door,0,10:00,student:under30|adult:60plus|adult:30to59|adult:30to59,70,10:07
9K5MS6,door,0,10:00,adult:30to59|student:30to59|adult:30to59,50,10:06
PAPXZB,online,0,10:00,adult:60plus,20,10:02
R8X4J8,door,0,10:00,adult:30to59|adult:notSaid,40,10:02
ZDVFNE,door,0,10:00,adult:30to59|student:30to59|student:30to59|student:30to59,50,10:04
DDDY4F,door,0,10:00,student:under30|adult:30to59|adult:30to59|student:60plus,60,10:04
WVRZSS,door,0,10:00,adult:30to59|adult:30to59|adult:under30|student:under30,70,10:01
6EP4HE,door,0,10:00,student:30to59|adult:60plus,30,10:02
TSS2J4,online,0,11:00,adult:30to59|student:30to59|adult:60plus,50,
W5PCHB,door,0,11:00,student:30to59|adult:30to59,30,
QGVKV3,door,0,11:00,adult:30to59|adult:under30|student:60plus|adult:notSaid,70,
STY8SB,door,0,11:00,adult:under30|student:30to59,30,
7ENKGH,online,0,11:00,adult:30to59|student:30to59|adult:notSaid,50,
J94GMX,online,0,11:00,student:under30,10,
ASPMA5,door,0,11:00,student:30to59|adult:30to59|student:30to59|adult:30to59,60,
49VJW7,online,0,11:00,adult:30to59,20,
3FP7D2,door,0,11:00,adult:30to59|adult:60plus|adult:60plus,60,
HV9SVF,door,0,11:00,adult:60plus|adult:under30,40,
3KH2MD,online,0,11:00,adult:notSaid|adult:notSaid|adult:under30,60,
FLZPLB,online,0,11:00,adult:notSaid|adult:60plus,40,
VU7Y8U,door,0,11:00,adult:30to59|student:30to59|student:notSaid|student:30to59,50,
MAYTMF,door,0,11:00,adult:60plus|adult:under30|student:30to59|student:60plus,60,
3SZH3Z,door,0,11:00,adult:notSaid|student:30to59|adult:30to59,50,
ZSJZH5,door,0,11:00,student:60plus|adult:under30|student:30to59,40,
HJEED6,door,0,12:00,adult:30to59|adult:30to59|adult:30to59|student:60plus,70,
Z825MT,online,0,12:00,adult:30to59|student:30to59|adult:notSaid,50,
NEQYV6,door,0,12:00,adult:under30,20,
S8TU8N,door,0,12:00,adult:30to59|student:30to59|student:60plus,40,
M6FYGS,door,0,12:00,student:under30|adult:30to59|student:under30|adult:30to59,60,
KYFSM4,door,0,12:00,student:30to59|adult:30to59|student:under30,40,
U2357F,online,0,12:00,student:under30,10,
HVLAVB,online,0,12:00,adult:30to59|adult:under30,40,
XT3TCC,door,0,12:00,student:60plus|adult:60plus,30,
89PD58,door,0,12:00,adult:under30|adult:30to59|student:30to59,50,
DRCTDC,door,0,12:00,adult:30to59|adult:30to59,40,
WH4ENB,online,0,12:00,student:30to59|adult:60plus,30,
XY566N,door,0,12:00,student:30to59|adult:30to59|adult:notSaid,50,
3EMZX5,online,0,12:00,student:under30|student:under30,20,
DNYFQR,door,0,12:00,adult:30to59|adult:30to59|student:notSaid,50,
J2YK8T,door,0,13:00,student:60plus,10,
FD5EMX,door,0,13:00,adult:60plus|adult:30to59|adult:60plus|student:30to59,70,
FH3FPL,door,0,13:00,adult:under30|adult:under30|adult:60plus|adult:under30,80,
7F2A7Z,online,0,13:00,adult:30to59,20,
YYXL7C,online,0,13:00,adult:30to59|adult:under30|adult:30to59,60,
39ESAR,door,0,13:00,adult:30to59|adult:under30,40,
HHM3BU,door,0,13:00,adult:under30,20,
A5RGGR,door,0,13:00,adult:60plus,20,
UVAXXE,door,0,13:00,adult:30to59,20,
AW4CJ8,door,0,13:00,adult:under30|student:notSaid|adult:30to59|adult:30to59,70,
36RTWR,door,0,13:00,adult:notSaid|adult:30to59,40,
3NN37T,online,0,13:00,student:30to59|student:30to59,20,
T5RXA2,door,0,13:00,adult:30to59|student:60plus,30,
MWJEFE,door,0,13:00,adult:60plus,20,
MLSLQ4,online,0,14:00,student:30to59,10,
JFVV9E,door,0,14:00,adult:30to59|student:under30|student:60plus|adult:30to59,60,
PXQ8HT,door,0,14:00,adult:30to59|adult:30to59|student:under30|adult:30to59,70,
MKCCBK,door,0,14:00,adult:under30|adult:60plus|adult:30to59,60,
NTXZ4Q,door,0,14:00,adult:30to59|adult:30to59,40,
74VH53,door,0,14:00,adult:notSaid|student:30to59|adult:30to59|adult:30to59,70,
NP6F38,door,0,14:00,adult:30to59|adult:30to59|adult:under30|student:30to59,70,
CXBFR4,door,0,14:00,student:30to59|adult:30to59|adult:under30|student:30to59,60,
PV6XP4,door,0,14:00,adult:under30|student:notSaid|adult:notSaid,50,
7ZCCFR,door,0,14:00,student:60plus|adult:under30|adult:30to59|student:60plus,60,
P5A4EF,door,0,14:00,student:30to59|student:30to59|adult:60plus|adult:under30,60,
G6FW3Q,door,0,14:00,adult:under30,20,
7EBEGC,door,0,14:00,student:30to59|student:30to59|student:30to59|adult:notSaid,50,
85SJJF,online,0,14:00,student:under30|adult:30to59,30,
VHNETF,door,0,14:00,adult:60plus|adult:30to59,40,
UQFBCV,door,0,14:00,adult:30to59|adult:30to59|adult:30to59|student:notSaid,70,
N8FYFU,door,0,14:00,adult:30to59|adult:60plus,40,
TTHWRR,door,0,14:00,student:30to59|adult:30to59,30,
4FKJFP,door,0,14:00,adult:30to59|adult:30to59|adult:30to59,60,
4AZL6L,door,0,14:00,student:30to59|student:30to59,20,
GMZTPN,online,0,14:00,adult:30to59,20,
NB89SQ,door,0,15:00,adult:30to59|adult:30to59,40,
QQF2N4,online,0,15:00,adult:30to59|adult:30to59,40,
S2BK6B,door,0,15:00,adult:under30|student:30to59|student:30to59|adult:under30,60,
H9H6VF,online,0,15:00,student:30to59,10,
WGK4F8,online,0,15:00,student:under30,10,
QSF9QR,online,0,15:00,adult:notSaid|student:60plus|adult:30to59|adult:30to59,70,
WT6WFP,door,0,15:00,adult:60plus|adult:30to59|adult:60plus,60,
B7BM5Y,door,0,15:00,student:under30|adult:60plus|adult:30to59,50,
DRXXKG,door,0,15:00,adult:60plus|adult:30to59,40,
3ZRZD2,online,1,10:00,student:60plus|adult:notSaid|adult:under30,50,
N56VG6,online,1,11:00,adult:30to59|student:30to59,30,
PQRUX2,online,1,11:00,student:30to59,10,
TV7NJ5,online,1,11:00,adult:under30,20,
QWXYWU,online,1,11:00,adult:under30|adult:30to59,40,
6AN44G,online,1,12:00,student:30to59|adult:notSaid,30,
Q5CDQ2,online,1,12:00,adult:30to59|adult:under30,40,
F8XVB7,online,1,13:00,student:under30|adult:60plus,30,
9FWMSW,online,1,14:00,adult:30to59|adult:under30|adult:30to59,60,
JA8UXA,online,1,14:00,adult:30to59,20,
RK7YLZ,online,1,14:00,student:30to59,10,
9BEF5N,online,1,15:00,adult:30to59|student:notSaid,30,
N9FNBM,online,2,10:00,adult:60plus|adult:30to59,40,
3EJTAV,online,2,11:00,adult:under30|adult:30to59|adult:under30|adult:30to59,80,
L3EB66,online,2,11:00,adult:30to59,20,
LWSVTX,online,2,12:00,adult:30to59|adult:30to59,40,
QKVYP9,online,2,12:00,student:30to59,10,
D3CZYS,online,2,13:00,adult:notSaid,20,
H9WPL2,online,2,14:00,adult:30to59,20,
DZF7TY,online,2,14:00,adult:30to59,20,
WBKA9K,online,2,14:00,adult:60plus|student:30to59,30,
V8KZUD,online,2,15:00,adult:notSaid,20,`;

export function parseSampleOrders(): SampleOrderRow[] {
  const lines = RAW_SAMPLE_CSV.trim().split('\n');
  const rows: SampleOrderRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const [code, channel, dayOffsetStr, time, visitorsRaw, totalStr, usedAtRaw] =
      line.split(',');
    const visitors: VisitorItem[] = visitorsRaw.split('|').map((item) => {
      const [type, ageGroup] = item.split(':');
      return {
        type: type as TicketType,
        ageGroup: ageGroup as AgeGroup,
      };
    });
    rows.push({
      code,
      channel: channel as SaleChannel,
      dayOffset: Number(dayOffsetStr) as 0 | 1 | 2,
      time: time as EntryTime,
      visitors,
      totalEgp: Number(totalStr),
      usedAt: usedAtRaw && usedAtRaw.trim().length > 0 ? usedAtRaw.trim() : null,
    });
  }
  return rows;
}
