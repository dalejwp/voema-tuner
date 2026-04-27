import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

export function parseRomRaider(xmlString) {
  const doc = parser.parse(xmlString);
  const roms = doc?.roms?.rom;
  if (!roms) throw new Error('Not a valid RomRaider definition file');

  const romList = Array.isArray(roms) ? roms : [roms];
  const rom = romList[0];

  const rawTables = rom.table ? (Array.isArray(rom.table) ? rom.table : [rom.table]) : [];

  return {
    version: rom['@_xmlid'] || '1.0',
    author: 'RomRaider Community',
    ecuId: rom.romid?.internalidbytes || '',
    tables: rawTables.map(_parseRRTable).filter(Boolean),
  };
}

function _parseRRTable(t) {
  try {
    const type = t['@_type'] || '2D';
    const axes = t.table ? (Array.isArray(t.table) ? t.table : [t.table]) : [];
    const xAxis = axes.find(a => a['@_type'] === 'X Axis' || a['@_type'] === 'Static X Axis');
    const yAxis = axes.find(a => a['@_type'] === 'Y Axis' || a['@_type'] === 'Static Y Axis');

    const scaling = _findScaling(t);

    return {
      id: t['@_name']?.replace(/\s/g, '_').toLowerCase() || String(Math.random()),
      name: t['@_name'] || 'Unnamed',
      category: t['@_category'] || 'General',
      address: parseInt(t['@_storageaddress'] || '0', 16),
      rows: parseInt(t['@_sizey'] || (yAxis ? yAxis['@_size'] : 1) || 1),
      cols: parseInt(t['@_sizex'] || (xAxis ? xAxis['@_size'] : 1) || 1),
      rowAxis: {
        name: yAxis?.['@_name'] || 'RPM',
        unit: yAxis ? _getUnit(yAxis['@_name']) : 'rpm',
        values: _parseStaticValues(yAxis),
      },
      colAxis: {
        name: xAxis?.['@_name'] || 'Load',
        unit: xAxis ? _getUnit(xAxis['@_name']) : '%',
        values: _parseStaticValues(xAxis),
      },
      dataType: _mapStorageType(t['@_storagetype'] || 'uint8'),
      scaling: {
        factor: parseFloat(scaling?.['@_toexpr']?.match(/x\*([0-9.]+)/i)?.[1] || '1'),
        offset: parseFloat(scaling?.['@_toexpr']?.match(/\+\s*([0-9.]+)/)?.[1] || '0'),
        unit: scaling?.['@_units'] || '',
        min: parseFloat(scaling?.['@_min'] || '0'),
        max: parseFloat(scaling?.['@_max'] || '100'),
        format: scaling?.['@_format'] || '%.2f',
      },
      description: t['@_description'] || '',
    };
  } catch {
    return null;
  }
}

function _findScaling(t) {
  if (t.scaling) return t.scaling;
  if (t['@_scaling']) return { '@_units': t['@_scaling'] };
  return null;
}

function _parseStaticValues(axis) {
  if (!axis) return [];
  const data = axis.data;
  if (!data) return [];
  const raw = typeof data === 'string' ? data : String(data);
  return raw.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v));
}

function _getUnit(name) {
  if (!name) return '';
  if (/rpm/i.test(name)) return 'rpm';
  if (/load|tps|throttle/i.test(name)) return '%';
  if (/temp|ect|iat/i.test(name)) return '°C';
  if (/map|pressure/i.test(name)) return 'kPa';
  return '';
}

function _mapStorageType(type) {
  const t = type.toLowerCase();
  if (t.includes('float')) return 'float';
  if (t.includes('16')) return 'uint16';
  return 'uint8';
}
