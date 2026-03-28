import PDFDocument from "pdfkit";
import type { Response } from "express";

const BLUE = "#0760FB";
const DARK = "#1A1A2E";
const GREY = "#6B7280";
const LIGHT_GREY = "#F3F4F6";
const WHITE = "#FFFFFF";
const GREEN = "#10B981";
const PURPLE = "#7159FF";

const tiers = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    color: GREY,
    hours: "1 hour",
    mins: "60 min/month",
    features: [
      "Full Task Manager",
      "Cloud Sync",
      "Voice Notes",
      "60 min transcription/month",
    ],
  },
  {
    name: "Pro",
    price: "$4.99",
    period: "/month",
    color: GREEN,
    hours: "10 hours",
    mins: "600 min/month",
    features: [
      "Everything in Free",
      "AI Summaries",
      "10 hrs transcription/month",
      "Priority support",
    ],
  },
  {
    name: "Plus",
    price: "$7.99",
    period: "/month",
    color: PURPLE,
    hours: "20 hours",
    mins: "1,200 min/month",
    features: [
      "Everything in Pro",
      "AI Summaries",
      "20 hrs transcription/month",
      "Priority support",
    ],
  },
  {
    name: "Max",
    price: "$14.99",
    period: "/month",
    color: BLUE,
    hours: "45 hours",
    mins: "Fair use* (2,700 min/month)",
    features: [
      "Everything in Plus",
      "Unlimited AI Summaries",
      "45 hrs transcription/month",
      "Priority support",
    ],
    badge: "BEST VALUE",
  },
];

const competitors = [
  {
    name: "Fireflies Pro",
    price: "$10.00/mo",
    transcription: "Unlimited*",
    note: "No task manager. AI credits extra.",
    highlight: false,
  },
  {
    name: "Otter Pro",
    price: "$8.33/mo",
    transcription: "1,200 min/month",
    note: "No task manager. Desktop-first.",
    highlight: false,
  },
  {
    name: "Fathom Pro",
    price: "$19.00/mo",
    transcription: "Unlimited recordings",
    note: "No mobile recording. Desktop only.",
    highlight: false,
  },
  {
    name: "Simplrr Plus",
    price: "$7.99/mo",
    transcription: "1,200 min/month",
    note: "Full task manager. Mobile-first. Cheaper.",
    highlight: true,
  },
  {
    name: "Simplrr Max",
    price: "$14.99/mo",
    transcription: "2,700 min/month (45 hrs)",
    note: "Everything. Best value for power users.",
    highlight: true,
  },
];

export function generatePricingPdf(res: Response): void {
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="Simplrr-Pricing.pdf"'
  );

  doc.pipe(res);

  const pageWidth = doc.page.width;
  const margin = 50;
  const contentWidth = pageWidth - margin * 2;

  doc.rect(0, 0, pageWidth, 120).fill(BLUE);

  doc
    .font("Helvetica-Bold")
    .fontSize(36)
    .fillColor(WHITE)
    .text("Simplrr", margin, 28);

  doc
    .font("Helvetica")
    .fontSize(13)
    .fillColor("rgba(255,255,255,0.85)")
    .text("Task Management + AI Voice & Meeting Intelligence", margin, 72);

  doc
    .font("Helvetica")
    .fontSize(11)
    .fillColor("rgba(255,255,255,0.7)")
    .text("Cheaper than every competitor. More product than every competitor.", margin, 94);

  let y = 140;

  doc
    .font("Helvetica-Bold")
    .fontSize(16)
    .fillColor(DARK)
    .text("Pricing Plans", margin, y);

  y += 28;

  const cardWidth = (contentWidth - 30) / 4;
  const cardHeight = 200;

  tiers.forEach((tier, i) => {
    const x = margin + i * (cardWidth + 10);

    doc.roundedRect(x, y, cardWidth, cardHeight, 8).fill(LIGHT_GREY);

    doc.rect(x, y, cardWidth, 36).fill(tier.color);
    doc.roundedRect(x, y, cardWidth, 36, 8).fill(tier.color);
    doc.rect(x, y + 20, cardWidth, 16).fill(tier.color);

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(WHITE)
      .text(tier.name, x, y + 12, { width: cardWidth, align: "center" });

    doc
      .font("Helvetica-Bold")
      .fontSize(20)
      .fillColor(tier.color)
      .text(tier.price, x, y + 44, { width: cardWidth, align: "center" });

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(GREY)
      .text(tier.period, x, y + 68, { width: cardWidth, align: "center" });

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(DARK)
      .text(tier.hours, x, y + 86, { width: cardWidth, align: "center" });

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(GREY)
      .text(tier.mins, x, y + 100, { width: cardWidth, align: "center" });

    doc
      .moveTo(x + 8, y + 116)
      .lineTo(x + cardWidth - 8, y + 116)
      .strokeColor("#D1D5DB")
      .lineWidth(0.5)
      .stroke();

    let fy = y + 122;
    tier.features.forEach((feature) => {
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(DARK)
        .text(`• ${feature}`, x + 8, fy, { width: cardWidth - 16 });
      fy += 14;
    });
  });

  y += cardHeight + 28;

  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .fillColor(DARK)
    .text("How We Compare", margin, y);

  y += 20;

  doc.rect(margin, y, contentWidth, 20).fill(LIGHT_GREY);
  const colWidths = [120, 80, 130, contentWidth - 120 - 80 - 130];
  const headers = ["Product", "Price", "Transcription", "Notes"];
  let cx = margin;
  headers.forEach((h, i) => {
    doc
      .font("Helvetica-Bold")
      .fontSize(8)
      .fillColor(GREY)
      .text(h.toUpperCase(), cx + 6, y + 6, { width: colWidths[i] - 6 });
    cx += colWidths[i];
  });

  y += 20;

  competitors.forEach((comp, idx) => {
    const rowH = 22;
    const bg = comp.highlight ? "#EEF2FF" : idx % 2 === 0 ? WHITE : LIGHT_GREY;
    doc.rect(margin, y, contentWidth, rowH).fill(bg);

    const textColor = comp.highlight ? BLUE : DARK;
    const noteColor = comp.highlight ? BLUE : GREY;
    const fontName = comp.highlight ? "Helvetica-Bold" : "Helvetica";

    cx = margin;
    const rowData = [comp.name, comp.price, comp.transcription, comp.note];
    rowData.forEach((val, i) => {
      const color = i === 3 ? noteColor : textColor;
      doc
        .font(i === 0 ? fontName : "Helvetica")
        .fontSize(8.5)
        .fillColor(color)
        .text(val, cx + 6, y + 7, { width: colWidths[i] - 10 });
      cx += colWidths[i];
    });

    y += rowH;
  });

  y += 20;

  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(GREY)
    .text(
      "* Max plan fair use policy: up to 2,700 minutes (45 hours) of transcription per calendar month. This covers 99% of users. Users significantly exceeding this may be contacted.",
      margin,
      y,
      { width: contentWidth }
    );

  y += 30;

  doc.rect(0, y, pageWidth, 36).fill(DARK);
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor(WHITE)
    .text("simplrr.app", 0, y + 13, { width: pageWidth, align: "center" });

  doc.end();
}
