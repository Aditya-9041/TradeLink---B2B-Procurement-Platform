import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { config } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCHEMA_PATH = path.resolve(__dirname, '../schema.sql');

export async function ensureSchema(engine) {
  const ddl = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  await engine.exec(ddl);
}

export function getDefaultSettings() {
  return {
    platformName: 'TradeLink B2B Procurement',
    platformFeePercent: 1.5,
    gstRatePercent: 18,
    escrowEnabled: true,
    autoApproveVerifiedSellers: false,
    requireKycForRfqs: true,
    maintenanceMode: false,
    defaultCurrency: 'INR',
    supportEmail: 'support@tradelink.com',
  };
}

export function getDefaultPgConfig() {
  return {
    host: config.pg.host || 'localhost',
    port: Number(config.pg.port || 5432),
    database: config.pg.database || 'tradelink_db',
    user: config.pg.user || 'postgres',
    sslMode: config.pg.sslMode || 'prefer',
    connectionUrlConfigured: Boolean(config.databaseUrl),
  };
}

export async function seedDatabase(engine, { forceReset = false } = {}) {
  await ensureSchema(engine);

  if (!forceReset) {
    const existing = await engine.query('SELECT COUNT(*)::int AS cnt FROM materials');
    const settingsRes = await engine.query("SELECT key FROM platform_settings WHERE key = 'general'");
    if (existing.rows[0]?.cnt > 0 && settingsRes.rows.length > 0) {
      // Ensure Anvi admin exists even if DB was pre-populated externally
      const anviHash = await bcrypt.hash(config.adminDefaultPassword, 10);
      await engine.query(
        `INSERT INTO users (id, email, password, name, role, company, designation, verified, suspended, phone, location, gstin)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (email) DO NOTHING`,
        [
          'USR-ADMIN-ANVI',
          'anvi@admin.in',
          anviHash,
          'Anvi',
          'admin',
          'TradeLink Operations Center',
          'Platform Super Administrator',
          true,
          false,
          '+91 98000 00001',
          'India',
          '07AAACT2026A1Z5',
        ]
      );

      // Backfill seller_feedbacks baseline if newly added schema table is empty
      const fbCountRes = await engine.query('SELECT COUNT(*)::int AS cnt FROM seller_feedbacks');
      if ((fbCountRes.rows[0]?.cnt || 0) === 0) {
        await seedCompletedFeedbackBaseline(engine);
      }

      return { seeded: false };
    }
  }

  const adminAnviHash = await bcrypt.hash(config.adminDefaultPassword, 10);
  const adminBackupHash = await bcrypt.hash('admin123', 10);
  const demoUserHash = await bcrypt.hash(config.demoDefaultPassword, 10);

  await engine.withTransaction(async (tx) => {
    if (forceReset) {
      await tx.exec(`
        TRUNCATE TABLE seller_feedbacks, quotations, orders, messages, moderation_queue, audit_logs, rfqs, materials, users, platform_settings CASCADE;
      `);
    }

    const users = [
      [
        'USR-ADMIN-ANVI',
        'anvi@admin.in',
        adminAnviHash,
        'Anvi',
        'admin',
        'TradeLink Operations Center',
        'Platform Super Administrator',
        true,
        false,
        '+91 98000 00001',
        'India',
        '07AAACT2026A1Z5',
        '2026-09-01T00:00:00Z',
      ],
      [
        'USR-ADMIN-01',
        'admin@tradelink.com',
        adminBackupHash,
        'Platform Administrator',
        'admin',
        'TradeLink Operations Center',
        'Lead Marketplace Compliance Officer',
        true,
        false,
        '+91 11 4567 8900',
        'New Delhi, India',
        '07AAACT2026A1Z5',
        '2026-08-15T00:00:00Z',
      ],
      [
        'USR-BUYER-01',
        'buyer@apexcorp.in',
        demoUserHash,
        'Apex Manufacturing Corp',
        'buyer',
        'Apex Manufacturing Corp',
        'Strategic Procurement Lead',
        true,
        false,
        '+91 98140 23456',
        'Ludhiana, Punjab',
        '03AAACA1048B1Z2',
        '2026-09-01T08:00:00Z',
      ],
      [
        'USR-BUYER-02',
        'supply@novacomponents.com',
        demoUserHash,
        'Nova Components Pvt Ltd',
        'buyer',
        'Nova Components Pvt Ltd',
        'Head of Materials Sourcing',
        true,
        false,
        '+91 98220 44110',
        'Pune, Maharashtra',
        '27AAACN4021K1Z8',
        '2026-09-04T10:15:00Z',
      ],
      [
        'USR-SELLER-01',
        'seller@atlaspolymers.com',
        demoUserHash,
        'Atlas Polymers',
        'seller',
        'Atlas Polymers Private Limited',
        'Enterprise Sales Director',
        true,
        false,
        '+91 98250 87654',
        'Dahej, Gujarat',
        '24AAACA8821M1Z9',
        '2026-09-05T09:30:00Z',
      ],
      [
        'USR-SELLER-02',
        'sales@greencycle.in',
        demoUserHash,
        'GreenCycle Materials',
        'seller',
        'GreenCycle Materials Pvt Ltd',
        'Commercial Operations Lead',
        true,
        false,
        '+91 98260 33190',
        'Indore, Madhya Pradesh',
        '23AAACG5512P1Z4',
        '2026-09-06T11:00:00Z',
      ],
      [
        'USR-SELLER-03',
        'trade@bharatnonferrous.com',
        demoUserHash,
        'Bharat Non-Ferrous',
        'seller',
        'Bharat Non-Ferrous Alloys Ltd',
        'VP Industrial Accounts',
        true,
        false,
        '+91 98201 77432',
        'Taloja, Maharashtra',
        '27AAACB9921F1Z1',
        '2026-09-07T08:45:00Z',
      ],
      [
        'USR-SELLER-04',
        'compliance@chemsolv.in',
        demoUserHash,
        'ChemSolv India',
        'seller',
        'ChemSolv Specialty Chemicals',
        'Plant & Regulatory Manager',
        false,
        false,
        '+91 98791 55102',
        'Ankleshwar, Gujarat',
        '24AAACC7123L1Z6',
        '2026-09-20T12:00:00Z',
      ],
    ];

    for (const u of users) {
      await tx.query(
        `INSERT INTO users (id, email, password, name, role, company, designation, verified, suspended, phone, location, gstin, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (id) DO NOTHING`,
        u
      );
    }

    const materials = [
      [
        'MAT-101',
        'HDPE Granules, Injection Grade',
        'ATL-HDPE-IG-24',
        'Polymers',
        108,
        'INR',
        'kg',
        1000,
        '5–10 days',
        18500,
        'USR-SELLER-01',
        'Atlas Polymers',
        true,
        4.8,
        34,
        'Published',
        '◈',
        'Virgin High-Density Polyethylene granules engineered for high-precision injection moulding. Outstanding impact resistance, environmental stress crack resistance (ESCR), and food-grade compliance.',
        JSON.stringify({
          grade: 'Injection Grade MFI 8.0',
          density: '0.954 g/cm³',
          meltFlowIndex: '8.0 g/10 min (190°C/2.16kg)',
          tensileStrength: '26 MPa',
          packaging: '25 kg moisture-barrier multi-wall bags',
          compliance: 'FDA 21 CFR 177.1520, RoHS compliant',
          origin: 'Dahej, Gujarat, India',
        }),
      ],
      [
        'MAT-109',
        'Polypropylene Copolymer (PP-ICP), Auto Grade',
        'ATL-PP-ICP-09',
        'Polymers',
        118,
        'INR',
        'kg',
        1000,
        '4–7 days',
        22000,
        'USR-SELLER-01',
        'Atlas Polymers',
        true,
        4.9,
        21,
        'Published',
        '◈',
        'High-impact polypropylene copolymer formulated for automotive bumpers, battery cases, and heavy-duty industrial crates.',
        JSON.stringify({
          grade: 'PP Impact Copolymer MFI 12',
          density: '0.905 g/cm³',
          meltFlowIndex: '12.0 g/10 min (230°C/2.16kg)',
          izodImpact: '11.5 kJ/m²',
          packaging: '25 kg PP woven laminated bags',
          compliance: 'IATF 16949 & ISO 9001 certified',
          origin: 'Dahej, Gujarat, India',
        }),
      ],
      [
        'MAT-102',
        'Recycled PET Flakes (Hot Washed)',
        'GC-RPET-HW-10',
        'Polymers',
        82,
        'INR',
        'kg',
        2000,
        '5–10 days',
        32000,
        'USR-SELLER-02',
        'GreenCycle Materials',
        true,
        4.7,
        19,
        'Published',
        '♻',
        '100% post-consumer clear bottle-to-bottle hot washed PET flakes. PVC contamination < 50 ppm, moisture < 1%, suitable for sheet extrusion and polyester fiber spinning.',
        JSON.stringify({
          grade: 'A-Grade Clear Transparent',
          intrinsicViscosity: '0.74–0.78 dl/g',
          moistureContent: '< 0.8%',
          flakeSize: '8–12 mm',
          packaging: '1,000 kg PP jumbo bags',
          compliance: 'CPCB Certified Recycler',
          origin: 'Indore, Madhya Pradesh, India',
        }),
      ],
      [
        'MAT-103',
        'Industrial Copper Sheets (Electrolytic 99.9%)',
        'BNF-CU-999-SH',
        'Metals',
        748,
        'INR',
        'kg',
        500,
        '5–10 days',
        9200,
        'USR-SELLER-03',
        'Bharat Non-Ferrous',
        true,
        4.9,
        52,
        'Published',
        '▣',
        'ETP grade Electrolytic Tough Pitch copper sheets with 99.90% min copper purity. Exceptional electrical and thermal conductivity for busbars, transformers, and electrical switchgear.',
        JSON.stringify({
          grade: 'IS 191 / ASTM B152 ETP',
          thickness: '0.8 mm to 6.0 mm available',
          conductivity: '100% IACS minimum',
          hardness: 'Half Hard (HB 75–90)',
          packaging: 'Wooden pallets with anti-tarnish VCI paper',
          compliance: 'ISO 9001:2015, Mill Test Certificate enclosed',
          origin: 'Taloja, Maharashtra, India',
        }),
      ],
      [
        'MAT-104',
        'Mild Steel Coils (Hot Rolled, IS 2062 E250)',
        'ESW-HR-MS2062',
        'Metals',
        61,
        'INR',
        'kg',
        5000,
        '5–10 days',
        45000,
        null,
        'Eastern Steel Works',
        true,
        4.6,
        41,
        'Published',
        '◉',
        'Commercial quality structural hot rolled mild steel coils conforming to IS 2062 E250 Grade A. Excellent formability, bendability, and weldability for structural fabrication.',
        JSON.stringify({
          grade: 'IS 2062 E250 Gr.A / ASTM A36',
          thickness: '2.0 mm to 12.0 mm',
          width: '1250 mm / 1500 mm',
          yieldStrength: '250 MPa min',
          packaging: 'Eye-to-sky steel strapped coils',
          compliance: 'BIS License certified',
          origin: 'Jamshedpur, Jharkhand, India',
        }),
      ],
      [
        'MAT-105',
        'Portland Cement 53 Grade (OPC)',
        'SBM-OPC-53',
        'Construction',
        365,
        'INR',
        'bag',
        500,
        '3–7 days',
        12000,
        null,
        'SouthBuild Materials',
        true,
        4.5,
        28,
        'Published',
        '▤',
        'High-performance Ordinary Portland Cement 53 Grade providing high early and 28-day compressive strength (>53 MPa) for high-rise RCC buildings, bridges, and precast products.',
        JSON.stringify({
          grade: 'IS 12269:2013 Grade 53',
          compressiveStrength: '28 days ≥ 53 MPa',
          settingTime: 'Initial ≥ 30 min, Final ≤ 600 min',
          soundness: 'Le-Chatelier expansion ≤ 10 mm',
          packaging: '50 kg HDPE woven laminated bags',
          compliance: 'ISI Marked, Batch Test Certificate',
          origin: 'Tirunelveli, Tamil Nadu, India',
        }),
      ],
      [
        'MAT-106',
        'Cotton Yarn 30s Carded Knitting',
        'STX-CY-30K',
        'Textiles',
        184,
        'INR',
        'kg',
        1000,
        '5–10 days',
        14000,
        null,
        'Sundar Textiles',
        true,
        4.8,
        30,
        'Published',
        '◎',
        '100% natural ring spun cotton yarn 30s count carded for high-speed circular knitting machines. Low CSP variance, minimal hairiness, and uniform twist.',
        JSON.stringify({
          count: 'Ne 30/1 Carded',
          cspValue: '2750+ CSP',
          impurities: '< 15% Uster standard',
          waxing: 'Auto-coned & electronically cleared',
          packaging: '1.89 kg paper cones in corrugated cartons',
          compliance: 'OEKO-TEX Standard 100',
          origin: 'Coimbatore, Tamil Nadu, India',
        }),
      ],
      [
        'MAT-107',
        'Aluminium Ingots, ADC12 Die Casting',
        'PAW-ADC12',
        'Metals',
        265,
        'INR',
        'kg',
        1000,
        '4–8 days',
        24000,
        null,
        'Pawan Aluminium Works',
        true,
        4.7,
        16,
        'Published',
        '▥',
        'Secondary aluminium alloy ingots conforming to Japanese JIS H2118 ADC12 specification. Ideal for automotive precision pressure die casting.',
        JSON.stringify({
          grade: 'ADC12 (Al-Si-Cu alloy)',
          siliconContent: '9.6–12.0%',
          copperContent: '1.5–3.5%',
          ironContent: '0.9% max',
          packaging: 'Bundles of 500–1000 kg strapped with steel bands',
          compliance: 'Spectro analysis certificate per batch',
          origin: 'Alwar, Rajasthan, India',
        }),
      ],
      [
        'MAT-108',
        'Industrial Solvent — Toluene (Pure 99.8%)',
        'CSI-TOL-09',
        'Chemicals',
        91,
        'INR',
        'L',
        2000,
        '3–6 days',
        15000,
        'USR-SELLER-04',
        'ChemSolv India',
        false,
        4.4,
        8,
        'Pending review',
        '⚗',
        'High-purity industrial grade Toluene (methylbenzene) for solvent extraction, paints, resins, adhesives, and chemical syntheses.',
        JSON.stringify({
          purity: '99.80% min GC',
          density: '0.865–0.870 g/cm³ at 20°C',
          waterContent: '< 0.03%',
          boilingPoint: '110.6°C',
          packaging: '200 L epoxy lined steel drums / ISO tanker',
          compliance: 'PESO license compliance required',
          origin: 'Ankleshwar, Gujarat, India',
        }),
      ],
    ];

    for (const m of materials) {
      await tx.query(
        `INSERT INTO materials (id, title, sku, category, price, currency, unit, moq, lead_time, stock, seller_id, seller_name, seller_verified, rating, reviews_count, status, symbol, description, specs)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        m
      );
    }

    const rfqs = [
      [
        'RFQ-1048',
        'HDPE Granules for Automotive Injection Moulding',
        'HDPE Granules, Injection Grade',
        'Polymers',
        15000,
        'kg',
        'Injection Grade MFI 7–9',
        'Must be virgin material, MFI between 7.5 to 8.5. Certificate of Analysis (COA) required. No regrind acceptable. 25 kg multiwall moisture proof bags.',
        'High grade PP copolymer acceptable if MFI matches',
        105,
        'INR',
        'Industrial Area Phase VII, Ludhiana, Punjab - 141010',
        '2026-12-25',
        '25 kg moisture-proof multiwall bags',
        'Net 30 days after inspection',
        'COA & NABL Batch Test Report',
        'Receiving responses',
        'USR-BUYER-01',
        'Apex Manufacturing Corp',
        'buyer@apexcorp.in',
        8,
        6,
        '2026-10-01T09:15:00Z',
      ],
      [
        'RFQ-1047',
        'Pure Copper Sheets for Power Transformer Busbars',
        'Industrial Copper Sheets',
        'Metals',
        800,
        'kg',
        'Electrolytic Grade IS 191 ETP',
        'Sheet thickness 3.0 mm (±0.05 mm tolerance). Conductivity min 100% IACS. Half-hard temper. Anti-tarnish paper packaging required.',
        'None — strictly ETP 99.9% copper',
        730,
        'INR',
        'Chakan Industrial Zone, Pune, Maharashtra - 410501',
        '2026-12-28',
        'Wooden pallets with VCI paper',
        '50% Advance, 50% Against Delivery',
        'Mill Test Certificate (IS 191)',
        'Under review',
        'USR-BUYER-02',
        'Nova Components Pvt Ltd',
        'supply@novacomponents.com',
        5,
        4,
        '2026-10-02T11:30:00Z',
      ],
      [
        'RFQ-1049',
        'Hot-Washed rPET Flakes for Food-Grade Sheet Extrusion',
        'Recycled PET Flakes (Hot Washed)',
        'Polymers',
        20000,
        'kg',
        'Clear Bottle-to-Bottle Grade',
        'IV 0.74-0.78 dl/g, PVC < 50 ppm, moisture < 0.8%. Delivered in 1,000 kg jumbo bags.',
        'Virgin PET chips on competitive pricing',
        80,
        'INR',
        'Plot 14, Focal Point, Ludhiana, Punjab - 141010',
        '2026-12-30',
        '1,000 kg PP jumbo bags',
        'Net 30 days after inspection',
        'CPCB Certificate & Batch Lab Report',
        'Receiving responses',
        'USR-BUYER-01',
        'Apex Manufacturing Corp',
        'buyer@apexcorp.in',
        6,
        3,
        '2026-10-05T10:00:00Z',
      ],
      [
        'RFQ-1046',
        'Kraft Paper for Heavy Duty Corrugated Packaging',
        'Natural Virgin Kraft Paper 180 GSM',
        'Paper & Packaging',
        12000,
        'kg',
        'Virgin Pulp 180 GSM, BF 24',
        'Bursting factor > 24, Cobb 60 value < 30. Moisture 7-8%. Reel width 1200 mm.',
        null,
        42,
        'INR',
        'Sanand GIDC, Ahmedabad, Gujarat - 382110',
        '2026-09-30',
        'Stretch-wrapped kraft reels',
        'Net 15 days',
        'GSM & BF Lab Certificate',
        'Awarded',
        null,
        'Zenith Packaging Solutions',
        'purchase@zenithbox.com',
        6,
        6,
        '2026-09-15T08:00:00Z',
      ],
    ];

    for (const r of rfqs) {
      await tx.query(
        `INSERT INTO rfqs (id, title, material_name, category, quantity, unit, grade, specs, substitutes, target_price, currency, delivery_location, deadline, packaging, payment_terms, compliance_needed, status, buyer_id, buyer_name, buyer_contact, invited_sellers, viewed_count, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
         ON CONFLICT (id) DO NOTHING`,
        r
      );
    }

    const quotations = [
      [
        'QUO-501',
        'RFQ-1048',
        'USR-SELLER-01',
        'Atlas Polymers',
        true,
        4.8,
        15000,
        108,
        0,
        1620000,
        'INR',
        '5–7 days',
        'Net 30 days',
        'Delivered to buyer location (Ludhiana)',
        '2026-12-30',
        '25 kg bags on shrink-wrapped pallets',
        'Virgin injection grade, MFI 8.0 guaranteed. COA provided with each dispatch lot.',
        'Includes palletization and transit insurance.',
        'Shortlisted',
        '2026-10-01T12:30:00Z',
      ],
      [
        'QUO-502',
        'RFQ-1048',
        'USR-SELLER-02',
        'GreenCycle Materials',
        true,
        4.7,
        15000,
        104,
        0,
        1560000,
        'INR',
        '7–10 days',
        'Net 30 days',
        'Delivered to buyer location (Ludhiana)',
        '2026-12-28',
        '25 kg moisture-barrier bags',
        'Near-virgin injection grade batch with MFI 7.8. High tensile strength.',
        'Ready stock at Indore depot.',
        'Submitted',
        '2026-10-02T10:15:00Z',
      ],
      [
        'QUO-503',
        'RFQ-1048',
        null,
        'PolymerLink Industries',
        false,
        4.3,
        14000,
        106,
        0,
        1484000,
        'INR',
        '9–12 days',
        '50% advance, balance on dispatch',
        'Ex-factory (Panipat)',
        '2026-12-25',
        'Loose 25 kg bags',
        'Partial quantity of 14,000 kg available immediately. Remaining 1,000 kg in 15 days.',
        null,
        'Submitted',
        '2026-10-03T14:40:00Z',
      ],
      [
        'QUO-504',
        'RFQ-1047',
        'USR-SELLER-03',
        'Bharat Non-Ferrous',
        true,
        4.9,
        800,
        742,
        0,
        593600,
        'INR',
        '4–6 days',
        '50% advance, balance Net 15',
        'Delivered to Pune with transit insurance',
        '2026-12-30',
        'Treated wooden crates with VCI lining',
        'IS 191 ETP 99.9% purity certified by NABL accredited lab. Full mill test report included.',
        'Guaranteed zero surface oxidation on arrival.',
        'Shortlisted',
        '2026-10-03T09:00:00Z',
      ],
    ];

    for (const q of quotations) {
      await tx.query(
        `INSERT INTO quotations (id, rfq_id, seller_id, seller_name, seller_verified, rating, quoted_quantity, unit_price, delivery_charge, total_amount, currency, lead_time, payment_terms, delivery_terms, validity, packaging, specs_note, seller_notes, status, submitted_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
         ON CONFLICT (id) DO NOTHING`,
        q
      );
    }

    const orders = [
      [
        'ORD-2081',
        'ORD-2081',
        'MAT-102',
        'Recycled PET Flakes (Hot Washed)',
        'USR-SELLER-02',
        'GreenCycle Materials',
        'USR-BUYER-01',
        'Apex Manufacturing Corp',
        5000,
        'kg',
        82,
        73800,
        12500,
        496300,
        'INR',
        'Confirmed',
        '2026-10-04T15:20:00Z',
        '2026-12-15',
        'Industrial Area Phase VII, Ludhiana, Punjab - 141010',
        'Payment Verified (Escrow)',
        null,
        null,
        null,
        null,
        null,
        JSON.stringify([
          { label: 'Order Placed', date: 'Oct 04, 15:20', completed: true },
          { label: 'Confirmed & QC', date: 'Oct 06, 09:30', completed: true },
          { label: 'Dispatched', date: 'Pending dispatch', completed: false },
          { label: 'Delivered', date: 'Scheduled', completed: false },
        ]),
      ],
      [
        'ORD-2082',
        'ORD-2082',
        'MAT-101',
        'HDPE Granules, Injection Grade',
        'USR-SELLER-01',
        'Atlas Polymers',
        'USR-BUYER-01',
        'Apex Manufacturing Corp',
        2500,
        'kg',
        108,
        48600,
        8500,
        327100,
        'INR',
        'Processing',
        '2026-10-06T11:00:00Z',
        '2026-12-18',
        'Industrial Area Phase VII, Ludhiana, Punjab - 141010',
        'Payment Verified (Escrow)',
        null,
        null,
        null,
        null,
        null,
        JSON.stringify([
          { label: 'Order Placed', date: 'Oct 06, 11:00', completed: true },
          { label: 'Confirmed & QC', date: 'Pending seller confirmation', completed: false },
          { label: 'Dispatched', date: 'Pending', completed: false },
          { label: 'Delivered', date: 'Scheduled', completed: false },
        ]),
      ],
      [
        'ORD-2076',
        'ORD-2076',
        null,
        'Calcium Carbonate Micronized Powder',
        null,
        'MineralCore Industries',
        'USR-BUYER-01',
        'Apex Manufacturing Corp',
        16000,
        'kg',
        14.5,
        41760,
        0,
        273760,
        'INR',
        'Delivered',
        '2026-09-20T10:10:00Z',
        '2026-09-28',
        'Apex Warehouse Unit 2, Gurugram, Haryana',
        'Settled (Escrow Released)',
        null,
        null,
        'Safexpress Freight',
        'SFX-9928412',
        null,
        JSON.stringify([
          { label: 'Order Placed', date: 'Sep 20, 10:10', completed: true },
          { label: 'Confirmed & QC', date: 'Sep 21, 11:00', completed: true },
          { label: 'Dispatched', date: 'Sep 24, 16:45', completed: true },
          { label: 'Delivered', date: 'Sep 28, 14:15', completed: true },
        ]),
      ],
      [
        'ORD-2071',
        'ORD-2071',
        'MAT-103',
        'Industrial Copper Sheets (Electrolytic 99.9%)',
        'USR-SELLER-03',
        'Bharat Non-Ferrous',
        'USR-BUYER-02',
        'Nova Components Pvt Ltd',
        600,
        'kg',
        748,
        80784,
        12500,
        542084,
        'INR',
        'Dispatched',
        '2026-10-01T14:00:00Z',
        '2026-12-12',
        'Chakan Industrial Zone, Pune, Maharashtra',
        '50% Advance Paid',
        null,
        null,
        'VRL Logistics',
        'VRL-4410982',
        null,
        JSON.stringify([
          { label: 'Order Placed', date: 'Oct 01, 14:00', completed: true },
          { label: 'Confirmed & QC', date: 'Oct 02, 10:30', completed: true },
          { label: 'Dispatched', date: 'Oct 07, 18:20', completed: true },
          { label: 'Delivered', date: 'In Transit via VRL Logistics', completed: false },
        ]),
      ],
    ];

    for (const o of orders) {
      await tx.query(
        `INSERT INTO orders (id, order_number, material_id, material_title, seller_id, seller_name, buyer_id, buyer_name, quantity, unit, unit_price, gst_amount, freight_amount, total_amount, currency, status, placed_at, expected_delivery, delivery_address, payment_status, rfq_ref, quotation_ref, carrier, tracking_number, dispute_reason, tracking_steps)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        o
      );
    }

    const messages = [
      [
        'MSG-1',
        'TH-RFQ-1048',
        'Atlas Polymers — RFQ-1048 (HDPE Granules)',
        'USR-SELLER-01',
        'Atlas Polymers',
        'seller',
        'Apex Manufacturing Corp',
        'RFQ-1048',
        null,
        'Hello Apex team. We reviewed your RFQ for 15,000 kg HDPE granules. We can deliver within 5–7 days with full COA prior to dispatch.',
        '2026-10-01T14:10:00Z',
      ],
      [
        'MSG-2',
        'TH-RFQ-1048',
        'Atlas Polymers — RFQ-1048 (HDPE Granules)',
        'USR-BUYER-01',
        'Apex Manufacturing Corp',
        'buyer',
        'Atlas Polymers',
        'RFQ-1048',
        null,
        'Thanks for the quotation. Can you confirm the packaging is 25 kg palletized bags and that you can accept Net 30 payment terms?',
        '2026-10-01T16:25:00Z',
      ],
      [
        'MSG-3',
        'TH-RFQ-1048',
        'Atlas Polymers — RFQ-1048 (HDPE Granules)',
        'USR-SELLER-01',
        'Atlas Polymers',
        'seller',
        'Apex Manufacturing Corp',
        'RFQ-1048',
        null,
        'Confirmed! Both 25 kg bags and Net 30 terms are explicitly guaranteed in our quotation version 1.',
        '2026-10-01T17:05:00Z',
      ],
      [
        'MSG-4',
        'TH-ORD-2081',
        'GreenCycle Materials — ORD-2081',
        'USR-SELLER-02',
        'GreenCycle Materials',
        'seller',
        'Apex Manufacturing Corp',
        null,
        'MAT-102',
        'Order processing update: 5,000 kg batch is hot washed and passed QC testing. Dispatch is scheduled for tomorrow morning.',
        '2026-10-06T09:45:00Z',
      ],
      [
        'MSG-5',
        'TH-RFQ-1047',
        'Bharat Non-Ferrous — RFQ-1047',
        'USR-SELLER-03',
        'Bharat Non-Ferrous',
        'seller',
        'Nova Components Pvt Ltd',
        'RFQ-1047',
        'MAT-103',
        'Regarding RFQ-1047: We have 3.0 mm sheet stock ready. Will your team require third-party inspection before dispatch?',
        '2026-10-03T09:30:00Z',
      ],
    ];

    for (const msg of messages) {
      await tx.query(
        `INSERT INTO messages (id, thread_id, thread_title, sender_id, sender, sender_role, recipient, rfq_ref, material_ref, text, timestamp)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (id) DO NOTHING`,
        msg
      );
    }

    const moderationItems = [
      [
        'MOD-1',
        'Listing',
        'Industrial Solvent — Toluene (Pure 99.8%)',
        'ChemSolv India',
        'MAT-108',
        'PESO compliance and storage certificate review',
        'Pending',
        '2026-10-05T11:00:00Z',
      ],
      [
        'MOD-2',
        'Business',
        'ChemSolv Specialty Chemicals',
        'ChemSolv India',
        'USR-SELLER-04',
        'GSTIN and MSME Udyam KYC verification',
        'Pending',
        '2026-10-06T14:20:00Z',
      ],
      [
        'MOD-3',
        'Report',
        'Delayed dispatch query on ORD-2071',
        'Bharat Non-Ferrous',
        'ORD-2071',
        'Buyer requested transit milestone verification',
        'Investigating',
        '2026-10-07T08:50:00Z',
      ],
    ];

    for (const mod of moderationItems) {
      await tx.query(
        `INSERT INTO moderation_queue (id, type, entity, seller, target_id, reason, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (id) DO NOTHING`,
        mod
      );
    }

    await tx.query(
      `INSERT INTO platform_settings (key, value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      ['general', JSON.stringify(getDefaultSettings())]
    );

    await tx.query(
      `INSERT INTO platform_settings (key, value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      ['postgres_config', JSON.stringify(getDefaultPgConfig())]
    );

    await tx.query(
      `INSERT INTO audit_logs (id, actor, action, target, details, timestamp)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (id) DO NOTHING`,
      [
        'LOG-1001',
        'Anvi (anvi@admin.in)',
        'PORTAL_INIT',
        'PostgreSQL Production Engine',
        'Initialized TradeLink PostgreSQL schema, bcrypt auth, and relational seed baseline',
        '2026-10-07T09:00:00Z',
      ]
    );
  });

  await seedCompletedFeedbackBaseline(engine);

  return { seeded: true };
}

async function seedCompletedFeedbackBaseline(engine) {
  const completedOrders = [
    [
      'ORD-2074',
      'ORD-2074',
      'MAT-101',
      'HDPE Granules, Injection Grade',
      'USR-SELLER-01',
      'Atlas Polymers',
      'USR-BUYER-02',
      'Nova Components Pvt Ltd',
      4000,
      'kg',
      108,
      77760,
      9500,
      519260,
      'INR',
      'Delivered',
      '2026-09-12T09:30:00Z',
      '2026-09-20',
      'Chakan Industrial Zone, Pune, Maharashtra - 410501',
      'Settled (Escrow Released)',
      null,
      null,
      'TCI Freight',
      'TCI-7740119',
      null,
      JSON.stringify([
        { label: 'Order Placed', date: 'Sep 12, 09:30', completed: true },
        { label: 'Confirmed & QC', date: 'Sep 13, 14:00', completed: true },
        { label: 'Dispatched', date: 'Sep 15, 11:20', completed: true },
        { label: 'Delivered', date: 'Sep 19, 16:40', completed: true },
      ]),
    ],
    [
      'ORD-2075',
      'ORD-2075',
      'MAT-102',
      'Recycled PET Flakes (Hot Washed)',
      'USR-SELLER-02',
      'GreenCycle Materials',
      'USR-BUYER-02',
      'Nova Components Pvt Ltd',
      6000,
      'kg',
      82,
      88560,
      11000,
      591560,
      'INR',
      'Delivered',
      '2026-09-16T11:15:00Z',
      '2026-09-25',
      'Chakan Industrial Zone, Pune, Maharashtra - 410501',
      'Settled (Escrow Released)',
      null,
      null,
      'Safexpress Freight',
      'SFX-8812034',
      null,
      JSON.stringify([
        { label: 'Order Placed', date: 'Sep 16, 11:15', completed: true },
        { label: 'Confirmed & QC', date: 'Sep 17, 09:45', completed: true },
        { label: 'Dispatched', date: 'Sep 19, 15:10', completed: true },
        { label: 'Delivered', date: 'Sep 24, 13:05', completed: true },
      ]),
    ],
    [
      'ORD-2073',
      'ORD-2073',
      'MAT-103',
      'Industrial Copper Sheets (Electrolytic 99.9%)',
      'USR-SELLER-03',
      'Bharat Non-Ferrous',
      'USR-BUYER-02',
      'Nova Components Pvt Ltd',
      500,
      'kg',
      748,
      67320,
      8000,
      449320,
      'INR',
      'Delivered',
      '2026-09-08T08:40:00Z',
      '2026-09-16',
      'Chakan Industrial Zone, Pune, Maharashtra - 410501',
      'Settled (Escrow Released)',
      null,
      null,
      'VRL Logistics',
      'VRL-3309124',
      null,
      JSON.stringify([
        { label: 'Order Placed', date: 'Sep 08, 08:40', completed: true },
        { label: 'Confirmed & QC', date: 'Sep 09, 10:15', completed: true },
        { label: 'Dispatched', date: 'Sep 11, 17:00', completed: true },
        { label: 'Delivered', date: 'Sep 15, 11:50', completed: true },
      ]),
    ],
  ];

  const feedbacks = [
    [
      'FB-901',
      'ORD-2074',
      'ORD-2074',
      'MAT-101',
      'HDPE Granules, Injection Grade',
      'USR-BUYER-02',
      'Nova Components Pvt Ltd',
      'USR-SELLER-01',
      'Atlas Polymers',
      5,
      'Consistent MFI 8.0 lot quality & zero moisture',
      'All 160 palletized 25 kg bags arrived ahead of schedule with NABL Certificate of Analysis enclosed. Zero injection moulding rejects.',
      JSON.stringify(['On-Time Delivery', 'Spec Compliant', 'Great Packaging']),
      'Approved',
      'Verified against COA upload and timely TCI delivery confirmation.',
      'Anvi (anvi@admin.in)',
      '2026-09-21T10:00:00Z',
      '2026-09-20T09:15:00Z',
    ],
    [
      'FB-902',
      'ORD-2075',
      'ORD-2075',
      'MAT-102',
      'Recycled PET Flakes (Hot Washed)',
      'USR-BUYER-02',
      'Nova Components Pvt Ltd',
      'USR-SELLER-02',
      'GreenCycle Materials',
      5,
      'Clean hot-washed rPET with ultra-low PVC',
      'Very clear bottle-to-bottle flake grade and moisture tested below 0.7%. Responsive dispatch team kept waybills updated.',
      JSON.stringify(['Spec Compliant', 'Responsive Support']),
      'Approved',
      'Approved after CPCB compliance batch check.',
      'Anvi (anvi@admin.in)',
      '2026-09-26T12:30:00Z',
      '2026-09-25T14:20:00Z',
    ],
    [
      'FB-903',
      'ORD-2073',
      'ORD-2073',
      'MAT-103',
      'Industrial Copper Sheets (Electrolytic 99.9%)',
      'USR-BUYER-02',
      'Nova Components Pvt Ltd',
      'USR-SELLER-03',
      'Bharat Non-Ferrous',
      4,
      'High conductivity sheets, minor pallet wrap delay',
      'Copper purity and 100% IACS conductivity matched IS 191 spec with zero oxidation thanks to VCI lining. Carrier arrived one day later than estimated.',
      JSON.stringify(['Spec Compliant', 'Great Packaging']),
      'Pending Review',
      null,
      null,
      null,
      '2026-09-17T10:05:00Z',
    ],
  ];

  await engine.withTransaction(async (tx) => {
    for (const o of completedOrders) {
      await tx.query(
        `INSERT INTO orders (id, order_number, material_id, material_title, seller_id, seller_name, buyer_id, buyer_name, quantity, unit, unit_price, gst_amount, freight_amount, total_amount, currency, status, placed_at, expected_delivery, delivery_address, payment_status, rfq_ref, quotation_ref, carrier, tracking_number, dispute_reason, tracking_steps)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        o
      );
    }

    for (const f of feedbacks) {
      await tx.query(
        `INSERT INTO seller_feedbacks (id, order_id, order_number, material_id, material_title, buyer_id, buyer_name, seller_id, seller_name, rating, title, comment, tags, status, admin_note, reviewed_by, reviewed_at, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18)
         ON CONFLICT (order_id) DO NOTHING`,
        f
      );
    }
  });
}
