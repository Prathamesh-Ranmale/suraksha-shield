function formatINR(val) {
  return `INR ${Number(val || 0).toLocaleString('en-IN')}`;
}

function createPdfBuffer(buildFn) {
  const PDFDocument = require('pdfkit');
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    buildFn(doc);
    doc.end();
  });
}

function addHeader(doc, title, subtitle) {
  doc.fillColor('#003358').fontSize(20).font('Helvetica-Bold').text('Suraksha Shield');
  doc.fillColor('#5d6a7e').fontSize(10).font('Helvetica').text('Insurance Policy Selection Optimizer');
  doc.moveDown(0.5);
  doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#d9e2ec').stroke();
  doc.moveDown(0.8);
  doc.fillColor('#18202c').fontSize(16).font('Helvetica-Bold').text(title);
  if (subtitle) {
    doc.fillColor('#5d6a7e').fontSize(10).font('Helvetica').text(subtitle);
  }
  doc.moveDown(0.8);
}

function addDisclaimer(doc) {
  doc.moveDown(1.2);
  doc.moveTo(48, doc.y).lineTo(547, doc.y).strokeColor('#d9e2ec').stroke();
  doc.moveDown(0.4);
  doc
    .fillColor('#5d6a7e')
    .fontSize(8)
    .font('Helvetica')
    .text(
      'Disclaimer: Sample pricing and benefit information are illustrative demonstration data only, not guaranteed insurer quotations. Recommendations do not constitute underwriting approval or policy issuance.'
    );
}

async function generateRecommendationPdf(rec) {
  return createPdfBuffer((doc) => {
    addHeader(
      doc,
      'Recommendation Report',
      `Engine: ${rec.algorithmMeta?.engine || 'backtracking'} | Mode: ${rec.mode} | Date: ${new Date(rec.createdAt).toLocaleString()}`
    );

    const req = rec.requirementsSnapshot || {};
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#003358').text('Requirements Snapshot');
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#18202c')
      .text(
        `Category: ${req.category || 'all'} | Budget: ${formatINR(req.budget)} | Min Coverage: ${formatINR(req.requiredCoverage)} | Age: ${req.age ?? 'N/A'} | Risk Preference: ${req.riskPreference || 'any'}`
      );
    doc.moveDown(0.8);

    doc.fontSize(11).font('Helvetica-Bold').fillColor('#003358').text(`Recommended Results (${rec.recommendedResults.length})`);
    doc.moveDown(0.3);
    if (rec.recommendedResults.length === 0) {
      doc.fontSize(10).font('Helvetica').text('No eligible policies matched all mandatory constraints.');
    } else {
      rec.recommendedResults.slice(0, 10).forEach((item, idx) => {
        const names = (item.policySnapshots || []).map((p) => `${p.name} (${p.provider})`).join(' + ');
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#18202c').text(`${idx + 1}. ${names} — Score: ${item.score}/100`);
        doc
          .fontSize(9)
          .font('Helvetica')
          .fillColor('#5d6a7e')
          .text(`   Premium: ${formatINR(item.totalPremium)}/yr | Coverage: ${formatINR(item.totalCoverage)}`);
        if (item.summary) {
          doc.fontSize(9).font('Helvetica').fillColor('#18202c').text(`   ${item.summary}`);
        }
        doc.moveDown(0.4);
      });
    }

    if ((rec.rejectedPolicies || []).length > 0) {
      doc.moveDown(0.5);
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#003358').text(`Rejected Candidates (first 15 of ${rec.rejectedPolicies.length})`);
      rec.rejectedPolicies.slice(0, 15).forEach((rej) => {
        doc
          .fontSize(9)
          .font('Helvetica')
          .fillColor('#5d6a7e')
          .text(`- ${rej.policyName} (${rej.provider}): ${(rej.reasons || []).join(' ')}`);
      });
    }

    addDisclaimer(doc);
  });
}

async function generateComparisonPdf(comparison) {
  return createPdfBuffer((doc) => {
    addHeader(
      doc,
      comparison.title || 'Policy Comparison Report',
      `Policies compared: ${(comparison.policySnapshots || []).length} | Date: ${new Date(comparison.createdAt).toLocaleString()}`
    );

    (comparison.policySnapshots || []).forEach((p, idx) => {
      doc.fontSize(12).font('Helvetica-Bold').fillColor('#003358').text(`${idx + 1}. ${p.name}`);
      doc.fontSize(10).font('Helvetica').fillColor('#18202c');
      doc.text(`Provider: ${p.provider} | Category: ${p.type} | Risk: ${p.riskLevel}`);
      doc.text(`Premium (indicative): ${formatINR(p.premium)}/yr | Coverage: ${formatINR(p.coverage)}`);
      doc.text(`Ages: ${p.minAge}-${p.maxAge} yrs | Duration: ${p.durationYears} yr(s) | Waiting: ${p.waitingPeriodDays} days | Deductible: ${formatINR(p.deductible)}`);
      if (p.claimSettlementInfo?.ratioPercent != null) {
        doc.text(
          `Claim Settlement Info: ${p.claimSettlementInfo.ratioPercent}% (${p.claimSettlementInfo.reportingPeriod || 'period N/A'}, source: ${p.claimSettlementInfo.source || 'N/A'})`
        );
      }
      if ((p.benefits || []).length > 0) {
        doc.text(`Benefits: ${p.benefits.join(', ')}`);
      }
      if ((p.exclusions || []).length > 0) {
        doc.text(`Exclusions: ${p.exclusions.join(', ')}`);
      }
      doc.moveDown(0.7);
    });

    addDisclaimer(doc);
  });
}

async function generateSavedPoliciesPdf(savedPolicies) {
  return createPdfBuffer((doc) => {
    addHeader(doc, 'Saved Policies Report', `Total saved policies: ${savedPolicies.length}`);
    savedPolicies.forEach((s, idx) => {
      const p = s.policyId || {};
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#003358').text(`${idx + 1}. ${p.name || 'Archived Policy'}`);
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#18202c')
        .text(`Provider: ${p.provider || 'N/A'} | Type: ${p.type || 'N/A'} | Premium: ${formatINR(p.premium)}/yr | Coverage: ${formatINR(p.coverage)}`);
      if (s.notes) doc.fontSize(9).fillColor('#5d6a7e').text(`Note: ${s.notes}`);
      doc.moveDown(0.4);
    });
    addDisclaimer(doc);
  });
}

async function generateCatalogPdf(policies) {
  return createPdfBuffer((doc) => {
    addHeader(doc, 'Admin Policy Catalogue Report', `Total records: ${policies.length}`);
    policies.slice(0, 120).forEach((p, idx) => {
      doc
        .fontSize(9)
        .font('Helvetica')
        .fillColor('#18202c')
        .text(
          `${idx + 1}. ${p.name} | ${p.provider} | ${p.type} | ${p.status} | ${formatINR(p.premium)} | ${formatINR(p.coverage)}`
        );
    });
    addDisclaimer(doc);
  });
}

module.exports = {
  generateRecommendationPdf,
  generateComparisonPdf,
  generateSavedPoliciesPdf,
  generateCatalogPdf,
};
