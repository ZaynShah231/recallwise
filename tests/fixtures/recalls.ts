// Trimmed copies of real records from the CPSC, FDA and NHTSA APIs (fields we use only).
import type { CpscRecall } from "@/lib/sources/cpsc";
import type { FdaRecall } from "@/lib/sources/fda";
import type { NhtsaRecall } from "@/lib/sources/nhtsa";

export const cpscAnker: CpscRecall = {
  RecallID: 11080,
  RecallNumber: "27116",
  RecallDate: "2026-12-03T00:00:00",
  Title: "Fantasia Trading Recalls AnkerWork Speakers Due to Risk of Serious Injury from Overheating and Fire Hazards",
  Description:
    'This recall involves AnkerWork S500 Portable Conference Speakers. Each unit bears a unique serial number ("SN"), and the Model number A3305 printed on the back of the product. Only products with model number A3305 are included in this recall.',
  URL: "https://cpsc.gov/Recalls/2027/Fantasia-Trading-Recalls-AnkerWork-Speakers",
  Products: [{ Name: "AnkerWork S500 Portable Conference Speakers", Model: "", Type: "Speakers", Description: "" }],
  Manufacturers: [],
  Importers: [{ Name: "Fantasia Trading LLC, of Ontario, Canada" }],
  Distributors: [],
  Hazards: [{ Name: "The recalled speakers’ lithium-ion battery can overheat, posing risk of serious injury or death from fire hazard." }],
  Remedies: [{ Name: "Consumers should stop using the recalled speakers immediately and contact Fantasia Trading for a full refund." }],
  ProductUPCs: [],
  Images: [{ URL: "https://cpsc.gov/s3fs-public/Fantasia1.png" }],
};

export const cpscRockNPlay: CpscRecall = {
  RecallID: 8480,
  RecallNumber: "19-094",
  RecallDate: "2019-04-12T00:00:00",
  Title: "Fisher-Price Recalls Rock 'n Play Sleepers Due to Reports of Deaths",
  Description: "This recall involves all models of the Rock 'n Play Sleeper.",
  URL: "https://www.cpsc.gov/Recalls/2019/fisher-price-recalls-rock-n-play-sleepers",
  Products: [{ Name: "Rock 'n Play Sleepers", Type: "Infant Sleepers" }],
  Manufacturers: [{ Name: "Fisher-Price, of East Aurora, N.Y." }],
  Hazards: [{ Name: "Infant fatalities have occurred after infants rolled over while unrestrained." }],
  Remedies: [{ Name: "Refund" }],
  ProductUPCs: [{ UPC: "887961123456" }],
};

export const fdaCheese: FdaRecall = {
  recall_number: "F-0577-2024",
  event_id: "93745",
  status: "Ongoing",
  classification: "Class I",
  recalling_firm: "Rizo Lopez Foods, Inc.",
  product_description: "Rizo Bros Cotija (Grated) 8 oz, UPC 0 22811 11112 0",
  reason_for_recall: "Potential Listeria monocytogenes contamination",
  code_info: "Lot 22811 all codes",
  recall_initiation_date: "20240111",
  report_date: "20240124",
};

export const nhtsaBritax: NhtsaRecall = {
  Manufacturer: "Britax Child Safety, Inc.",
  NHTSACampaignNumber: "24C001000",
  ReportReceivedDate: "19/11/2024",
  Component: "CHILD SEAT",
  Summary:
    "Britax Child Safety, Inc. (Britax) is recalling certain One4Life Slim ClickTight All-in-One car seats with model numbers E1D197A, E1D197B, E1D197F, and E1D197G.",
  Consequence: "An incorrect label and user guide may result in an improperly installed child seat, increasing the risk of injury in a crash.",
  Remedy: "Britax will mail owners new labels, free of charge.",
  Make: "BRITAX",
  Model: "ONE4LIFE SLIM",
};
