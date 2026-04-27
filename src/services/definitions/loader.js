import { parseXDF } from './xdf-parser';
import { parseRomRaider } from './romraider-parser';

export const BUNDLED_DEFINITIONS = {
  'subaru-denso': [
    { variant: 'EJ20-JDM-2002', file: '/definitions/subaru/ej20-jdm-2002.json', size: '1MB' },
    { variant: 'EJ25-USDM-2006', file: '/definitions/subaru/ej25-usdm-2006.json', size: '1MB' },
    { variant: 'EJ257-STI-2008', file: '/definitions/subaru/ej257-sti-2008.json', size: '1MB' },
    { variant: 'FA20-BRZ-2013', file: '/definitions/subaru/fa20-brz-2013.json', size: '1MB' },
  ],
  'mitsubishi-evo': [
    { variant: 'EVO8-4G63-2003', file: '/definitions/mitsubishi/evo8-4g63-2003.json', size: '512KB' },
    { variant: 'EVO9-4G63-2006', file: '/definitions/mitsubishi/evo9-4g63-2006.json', size: '512KB' },
  ],
  'gm-ls': [
    { variant: 'LS1-F-Body-2001', file: '/definitions/gm/ls1-fbody-2001.json', size: '512KB' },
    { variant: 'LS2-GTO-2004', file: '/definitions/gm/ls2-gto-2004.json', size: '512KB' },
  ],
  'ford-modular': [
    { variant: 'Coyote-5.0-2011', file: '/definitions/ford/coyote-50-2011.json', size: '1MB' },
    { variant: 'GT350-5.2-2016', file: '/definitions/ford/gt350-52-2016.json', size: '1MB' },
  ],
  'vw-audi-med17': [
    { variant: 'MED17-2.0TFSI-EA888', file: '/definitions/vw-audi/med17-ea888.json', size: '2MB' },
    { variant: 'MED17-1.8TFSI-EA888', file: '/definitions/vw-audi/med17-18tfsi.json', size: '2MB' },
  ],
};

export function detectFormat(xmlString) {
  const trimmed = xmlString.trimStart();
  if (trimmed.includes('<XDFFORMAT') || trimmed.includes('XDFTABLE')) return 'xdf';
  if (trimmed.includes('<roms>') || trimmed.includes('<rom ') || trimmed.includes('<rom>')) return 'romraider';
  return 'unknown';
}

export async function loadDefinitionFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xdf,.xml,.json';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return reject(new Error('No file selected'));
      try {
        const text = await file.text();
        let schema;
        if (file.name.endsWith('.json')) {
          schema = JSON.parse(text);
        } else {
          const format = detectFormat(text);
          if (format === 'xdf') schema = parseXDF(text);
          else if (format === 'romraider') schema = parseRomRaider(text);
          else throw new Error('Unrecognised definition file format. Supported: TunerPro .xdf, RomRaider .xml');
        }
        resolve({ schema, fileName: file.name, format: file.name.endsWith('.json') ? 'json' : detectFormat(text) });
      } catch (err) {
        reject(err);
      }
    };
    input.click();
  });
}

export async function loadBundledDefinition(family, variant) {
  const defs = BUNDLED_DEFINITIONS[family];
  if (!defs) throw new Error(`No bundled definitions for family: ${family}`);
  const def = defs.find(d => d.variant === variant);
  if (!def) throw new Error(`Variant not found: ${variant}`);
  const res = await fetch(def.file);
  if (!res.ok) throw new Error(`Failed to load bundled definition: ${def.file}`);
  const schema = await res.json();
  return { schema, fileName: def.file, format: 'json' };
}
