import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('Internship DNA & Direct Application Links Test Suite', () => {
  const serviceFile = path.join(__dirname, '../src/services/internshipService.ts');
  const serviceContent = fs.readFileSync(serviceFile, 'utf8');

  test('ensureDirectApplyUrl function is exported and handles generic corporate redirects', () => {
    assert.match(serviceContent, /export function ensureDirectApplyUrl/);
    assert.match(serviceContent, /job-boards\.greenhouse\.io\/razorpay/);
    assert.match(serviceContent, /job-boards\.greenhouse\.io\/vercel/);
    assert.match(serviceContent, /google\.com\/about\/careers\/applications\/jobs\/results\/\?q=intern/);
  });

  test('INITIAL_INTERNSHIPS does not contain generic homepage career redirects', () => {
    assert.doesNotMatch(serviceContent, /applyUrl:\s*"https:\/\/razorpay\.com\/jobs"/);
    assert.doesNotMatch(serviceContent, /applyUrl:\s*"https:\/\/vercel\.com\/careers"/);
    assert.doesNotMatch(serviceContent, /applyUrl:\s*"https:\/\/cloud\.google\.com\/careers"/);
  });

  test('Razorpay Tech uses direct Greenhouse job board link', () => {
    assert.match(serviceContent, /title:\s*"Backend & Systems Intern \(Node\.js\/Go\)"[\s\S]*?applyUrl:\s*"https:\/\/job-boards\.greenhouse\.io\/razorpay"/);
  });

  test('UI and Navigation rename Career DNA to Internship DNA', () => {
    const navbarFile = path.join(__dirname, '../src/components/Navbar.tsx');
    const navbarContent = fs.readFileSync(navbarFile, 'utf8');
    assert.match(navbarContent, /> Internship DNA/);
    assert.match(navbarContent, /<span>Internship DNA<\/span>/);

    const homeFile = path.join(__dirname, '../src/app/page.tsx');
    const homeContent = fs.readFileSync(homeFile, 'utf8');
    assert.match(homeContent, />Internship DNA<\/h3>/);
    assert.match(homeContent, /Build Internship DNA/);

    const pricingFile = path.join(__dirname, '../src/app/pricing/page.tsx');
    const pricingContent = fs.readFileSync(pricingFile, 'utf8');
    assert.match(pricingContent, /Internship DNA: ENABLED/);
    assert.match(pricingContent, /Internship DNA: UNLIMITED/);
  });

  test('Career DNA API route has Global AI Scout integration and direct apply URL resolution', () => {
    const routeFile = path.join(__dirname, '../src/app/api/career-dna/route.ts');
    const routeContent = fs.readFileSync(routeFile, 'utf8');
    assert.match(routeContent, /fetchAIGlobalInternships/);
    assert.match(routeContent, /ensureDirectApplyUrl/);
    assert.match(routeContent, /aiController = new AbortController\(\)/);
    assert.match(routeContent, /setTimeout\(\(\) => aiController\.abort\(\),\s*12000\)/);
  });
});
