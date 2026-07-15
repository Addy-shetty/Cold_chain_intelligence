import { useCOICStore } from '../../store/coicStore';
import { REGIONS, SITES, FACILITIES, COLD_ROOMS } from '../../data/hierarchy';
import { format, subDays } from 'date-fns';

export function FilterBar() {
  const { filters, setFilters, selectedRegionId, selectedSiteId, selectedFacilityId, selectedRoomId,
    setSelectedRegion, setSelectedSite, setSelectedFacility, setSelectedRoom } = useCOICStore();

  const filteredSites = SITES.filter(s => !selectedRegionId || s.regionId === selectedRegionId);
  const filteredFacilities = FACILITIES.filter(f => !selectedSiteId || f.siteId === selectedSiteId);
  const filteredRooms = COLD_ROOMS.filter(r => !selectedFacilityId || r.facilityId === selectedFacilityId);

  return (
    <div className="flex items-center gap-2">
      {/* Region */}
      <select
        value={selectedRegionId}
        onChange={e => { setSelectedRegion(e.target.value); setSelectedSite(''); setSelectedFacility(''); setSelectedRoom(COLD_ROOMS[0].id); }}
        className="coic-select text-xs py-1.5 w-36"
      >
        <option value="">All Regions</option>
        {REGIONS.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>

      {/* Facility */}
      <select
        value={selectedFacilityId}
        onChange={e => { setSelectedFacility(e.target.value); const rooms = COLD_ROOMS.filter(r => r.facilityId === e.target.value); if (rooms.length) setSelectedRoom(rooms[0].id); }}
        className="coic-select text-xs py-1.5 w-40"
      >
        <option value="">All Facilities</option>
        {filteredFacilities.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>

      {/* Cold Room */}
      <select
        value={selectedRoomId}
        onChange={e => setSelectedRoom(e.target.value)}
        className="coic-select text-xs py-1.5 w-44"
      >
        {filteredRooms.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>

      {/* Date Range */}
      <select
        defaultValue="7"
        onChange={e => {
          const days = parseInt(e.target.value);
          setFilters({ dateFrom: subDays(new Date(), days).toISOString(), dateTo: new Date().toISOString() });
        }}
        className="coic-select text-xs py-1.5 w-32"
      >
        <option value="1">Last 24h</option>
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last 90 days</option>
      </select>
    </div>
  );
}
