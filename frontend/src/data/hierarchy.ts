// ============================================================
// COIC — Hierarchy Structure
// 3 Regions, 8 Sites, 15 Facilities, 25 Cold Rooms
// ============================================================

import type { Region, Site, Facility, ColdRoom } from '../types';

export const REGIONS: Region[] = [
  { id: 'r1', name: 'Gulf Region', timezone: 'Asia/Dubai', sites: [] },
  { id: 'r2', name: 'South Asia', timezone: 'Asia/Kolkata', sites: [] },
  { id: 'r3', name: 'Southeast Asia', timezone: 'Asia/Singapore', sites: [] },
];

export const SITES: Site[] = [
  { id: 's1', name: 'Dubai Cold Hub', regionId: 'r1', location: 'Dubai, UAE', facilities: [] },
  { id: 's2', name: 'Abu Dhabi Logistics', regionId: 'r1', location: 'Abu Dhabi, UAE', facilities: [] },
  { id: 's3', name: 'Sharjah Depot', regionId: 'r1', location: 'Sharjah, UAE', facilities: [] },
  { id: 's4', name: 'Mumbai Warehouse', regionId: 'r2', location: 'Mumbai, India', facilities: [] },
  { id: 's5', name: 'Bangalore Cold Chain', regionId: 'r2', location: 'Bangalore, India', facilities: [] },
  { id: 's6', name: 'Singapore Hub', regionId: 'r3', location: 'Singapore', facilities: [] },
  { id: 's7', name: 'Kuala Lumpur Depot', regionId: 'r3', location: 'Kuala Lumpur, Malaysia', facilities: [] },
  { id: 's8', name: 'Bangkok Central', regionId: 'r3', location: 'Bangkok, Thailand', facilities: [] },
];

export const FACILITIES: Facility[] = [
  { id: 'f1', name: 'DXB Pharma Vault', siteId: 's1', type: 'Pharmaceutical', coldRooms: [] },
  { id: 'f2', name: 'DXB Fresh Foods', siteId: 's1', type: 'Food & Beverage', coldRooms: [] },
  { id: 'f3', name: 'AUH Medical Storage', siteId: 's2', type: 'Medical', coldRooms: [] },
  { id: 'f4', name: 'AUH Dairy Hub', siteId: 's2', type: 'Dairy', coldRooms: [] },
  { id: 'f5', name: 'SHJ Distribution', siteId: 's3', type: 'Distribution', coldRooms: [] },
  { id: 'f6', name: 'BOM Pharma Complex', siteId: 's4', type: 'Pharmaceutical', coldRooms: [] },
  { id: 'f7', name: 'BOM Food Park', siteId: 's4', type: 'Food & Beverage', coldRooms: [] },
  { id: 'f8', name: 'BLR Bio Storage', siteId: 's5', type: 'Biotechnology', coldRooms: [] },
  { id: 'f9', name: 'BLR Vaccine Depot', siteId: 's5', type: 'Vaccines', coldRooms: [] },
  { id: 'f10', name: 'SIN Central Cold', siteId: 's6', type: 'Multi-purpose', coldRooms: [] },
  { id: 'f11', name: 'SIN Biomedical', siteId: 's6', type: 'Biomedical', coldRooms: [] },
  { id: 'f12', name: 'KUL Pharma Hub', siteId: 's7', type: 'Pharmaceutical', coldRooms: [] },
  { id: 'f13', name: 'KUL Food Chain', siteId: 's7', type: 'Food & Beverage', coldRooms: [] },
  { id: 'f14', name: 'BKK Medical Vault', siteId: 's8', type: 'Medical', coldRooms: [] },
  { id: 'f15', name: 'BKK Fresh Hub', siteId: 's8', type: 'Fresh Produce', coldRooms: [] },
];

export const COLD_ROOMS: ColdRoom[] = [
  // f1 - 2 rooms
  { id: 'cr01', name: 'Pharma Vault A', facilityId: 'f1', capacity: '500 sq.m', product: 'Pharmaceuticals', setTemp: 5, setHumidity: 60 },
  { id: 'cr02', name: 'Pharma Vault B', facilityId: 'f1', capacity: '300 sq.m', product: 'Biologics', setTemp: 4, setHumidity: 55 },
  // f2 - 2 rooms
  { id: 'cr03', name: 'Fresh Produce A', facilityId: 'f2', capacity: '400 sq.m', product: 'Fresh Vegetables', setTemp: 7, setHumidity: 65 },
  { id: 'cr04', name: 'Chilled Meats', facilityId: 'f2', capacity: '350 sq.m', product: 'Meat & Poultry', setTemp: 3, setHumidity: 58 },
  // f3 - 2 rooms
  { id: 'cr05', name: 'Medical Cold Room', facilityId: 'f3', capacity: '200 sq.m', product: 'Medical Supplies', setTemp: 6, setHumidity: 60 },
  { id: 'cr06', name: 'Reagent Store', facilityId: 'f3', capacity: '150 sq.m', product: 'Lab Reagents', setTemp: 4, setHumidity: 55 },
  // f4 - 1 room
  { id: 'cr07', name: 'Dairy Cold Room', facilityId: 'f4', capacity: '600 sq.m', product: 'Dairy Products', setTemp: 6, setHumidity: 70 },
  // f5 - 2 rooms
  { id: 'cr08', name: 'Distribution Hub A', facilityId: 'f5', capacity: '800 sq.m', product: 'Mixed Goods', setTemp: 7, setHumidity: 62 },
  { id: 'cr09', name: 'Distribution Hub B', facilityId: 'f5', capacity: '600 sq.m', product: 'Frozen Foods', setTemp: 2, setHumidity: 55 },
  // f6 - 2 rooms
  { id: 'cr10', name: 'BOM Pharma Room 1', facilityId: 'f6', capacity: '400 sq.m', product: 'Pharmaceuticals', setTemp: 5, setHumidity: 60 },
  { id: 'cr11', name: 'BOM Pharma Room 2', facilityId: 'f6', capacity: '300 sq.m', product: 'API Storage', setTemp: 4, setHumidity: 58 },
  // f7 - 2 rooms
  { id: 'cr12', name: 'Food Park Cold A', facilityId: 'f7', capacity: '700 sq.m', product: 'Processed Foods', setTemp: 6, setHumidity: 65 },
  { id: 'cr13', name: 'Food Park Cold B', facilityId: 'f7', capacity: '500 sq.m', product: 'Beverages', setTemp: 8, setHumidity: 68 },
  // f8 - 1 room
  { id: 'cr14', name: 'Bio Storage Alpha', facilityId: 'f8', capacity: '250 sq.m', product: 'Biological Samples', setTemp: 4, setHumidity: 55 },
  // f9 - 2 rooms
  { id: 'cr15', name: 'Vaccine Cold Room A', facilityId: 'f9', capacity: '300 sq.m', product: 'Vaccines', setTemp: 5, setHumidity: 58 },
  { id: 'cr16', name: 'Vaccine Cold Room B', facilityId: 'f9', capacity: '200 sq.m', product: 'Vaccines', setTemp: 5, setHumidity: 58 },
  // f10 - 2 rooms
  { id: 'cr17', name: 'SIN Cold Hub 1', facilityId: 'f10', capacity: '900 sq.m', product: 'General Cold', setTemp: 7, setHumidity: 63 },
  { id: 'cr18', name: 'SIN Cold Hub 2', facilityId: 'f10', capacity: '700 sq.m', product: 'Mixed Produce', setTemp: 6, setHumidity: 65 },
  // f11 - 1 room
  { id: 'cr19', name: 'Biomedical Store', facilityId: 'f11', capacity: '200 sq.m', product: 'Biomedical Devices', setTemp: 5, setHumidity: 55 },
  // f12 - 1 room
  { id: 'cr20', name: 'KUL Pharma Cold', facilityId: 'f12', capacity: '350 sq.m', product: 'Pharmaceuticals', setTemp: 5, setHumidity: 60 },
  // f13 - 1 room
  { id: 'cr21', name: 'KUL Food Cold', facilityId: 'f13', capacity: '600 sq.m', product: 'Fresh Foods', setTemp: 7, setHumidity: 65 },
  // f14 - 1 room
  { id: 'cr22', name: 'BKK Medical Cold', facilityId: 'f14', capacity: '250 sq.m', product: 'Medical Supplies', setTemp: 6, setHumidity: 60 },
  // f15 - 3 rooms
  { id: 'cr23', name: 'Fresh Hub Alpha', facilityId: 'f15', capacity: '500 sq.m', product: 'Fresh Fruits', setTemp: 8, setHumidity: 68 },
  { id: 'cr24', name: 'Fresh Hub Beta', facilityId: 'f15', capacity: '400 sq.m', product: 'Fresh Vegetables', setTemp: 6, setHumidity: 65 },
  { id: 'cr25', name: 'Chilled Deli', facilityId: 'f15', capacity: '300 sq.m', product: 'Deli Products', setTemp: 4, setHumidity: 60 },
];

// Build hierarchy lookup maps
export const ROOM_BY_ID: Record<string, ColdRoom> = {};
export const FACILITY_BY_ID: Record<string, Facility> = {};
export const SITE_BY_ID: Record<string, Site> = {};
export const REGION_BY_ID: Record<string, Region> = {};

COLD_ROOMS.forEach(r => ROOM_BY_ID[r.id] = r);
FACILITIES.forEach(f => FACILITY_BY_ID[f.id] = f);
SITES.forEach(s => SITE_BY_ID[s.id] = s);
REGIONS.forEach(r => REGION_BY_ID[r.id] = r);

export function getRoomFacility(roomId: string): Facility | undefined {
  const room = ROOM_BY_ID[roomId];
  return room ? FACILITY_BY_ID[room.facilityId] : undefined;
}

export function getRoomSite(roomId: string): Site | undefined {
  const facility = getRoomFacility(roomId);
  return facility ? SITE_BY_ID[facility.siteId] : undefined;
}

export function getRoomRegion(roomId: string): Region | undefined {
  const site = getRoomSite(roomId);
  return site ? REGION_BY_ID[site.regionId] : undefined;
}
