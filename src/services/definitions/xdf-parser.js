import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_' });

export function parseXDF(xmlString) {
  const doc = parser.parse(xmlString);
  const xdf = doc?.XDFFORMAT;
  if (!xdf) throw new Error('Not a valid XDF file');

  const header = xdf.XDFHEADER || {};
  const rawTables = xdf.XDFTABLE ? (Array.isArray(xdf.XDFTABLE) ? xdf.XDFTABLE : [xdf.XDFTABLE]) : [];

  return {
    version: header.fileversion || '1.0',
    author: header.author || 'Unknown',
    ecuId: header.datalayout?.['@_sizeinbytes'] ? String(header.datalayout['@_sizeinbytes']) : '',
    tables: rawTables.map(_parseXdfTable).filter(Boolean),
  };
}

function _parseXdfTable(t) {
  try {
    const axes = t.XDFAXIS ? (Array.isArray(t.XDFAXIS) ? t.XDFAXIS : [t.XDFAXIS]) : [];
    const xAxis = axes.find(a => a['@_id'] === 'x');
    const yAxis = axes.find(a => a['@_id'] === 'y');
    const zAxis = axes.find(a => a['@_id'] === 'z') || axes[0];

    const math = zAxis?.XDFMATH;
    const factor = math ? parseFloat(math['@_equation']?.match(/X\*([0-9.]+)/)?.[1] || '1') : 1;
    const offset = math ? parseFloat(math['@_equation']?.match(/\+([0-9.]+)/)?.[1] || '0') : 0;

    return {
      id: t['@_uniqueid'] || String(Math.random()),
      name: t.title || 'Unnamed Table',
      category: t.CATEGORYMEM?.['@_category'] || 'General',
      address: parseInt(t.XDFAXIS?.[0]?.embeddeddata?.['@_mmedaddress'] || '0', 16),
      rows: parseInt(t['@_uniqueid'] ? (yAxis?.indexcount || 1) : 1),
      cols: parseInt(xAxis?.indexcount || t.XDFAXIS?.[0]?.indexcount || 1),
      rowAxis: {
        name: yAxis?.title || 'RPM',
        unit: yAxis?.units || 'rpm',
        values: _parseAxisValues(yAxis),
      },
      colAxis: {
        name: xAxis?.title || 'Load',
        unit: xAxis?.units || '%',
        values: _parseAxisValues(xAxis),
      },
      dataType: _mapDataType(zAxis?.embeddeddata?.['@_mmedtypeflags']),
      scaling: { factor, offset, unit: zAxis?.units || '', min: 0, max: 100, format: '%.2f' },
      description: t.description || '',
    };
  } catch {
    return null;
  }
}

function _parseAxisValues(axis) {
  if (!axis?.EMBEDDEDDATA && !axis?.DALINK) return [];
  const raw = axis?.EMBEDDEDDATA?.['@_mmedaddress'];
  if (!raw) return [];
  return [];
}

function _mapDataType(flags) {
  if (!flags) return 'uint8';
  const f = parseInt(flags, 16);
  if (f & 0x04) return 'float';
  if (f & 0x02) return 'uint16';
  return 'uint8';
}
