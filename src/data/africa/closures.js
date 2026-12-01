// Machine-readable season closures for gates.js (§16.2 rule 3).
// The regulation text in regulations.js is the source; these rows restate only its
// dates as a 12-character month mask (January first): X = closed, C = a conflict or
// partial month (rated W with a "check" chip), any other letter = open.
// species: species keys or groups ('*' = all). scope narrows where the closure applies.
// Water month codes (X in water.months) are a second, per-water closure source.
var AFRICA_CLOSURES = [
  { regulationId: 'za_kzn_ezemvelo', species: ['trout'], mask: 'OOOOOOXXOOOO', scope: { regions: ['kzn'], waterTypes: ['river', 'stream'] }, datesUnknown: true,
    text: 'KZN trout rivers close in winter; stillwaters stay open. Exact dates not published; confirm with the club or Ezemvelo.' },
  { regulationId: 'za_wc_cps', species: ['trout'], mask: 'OOOOOXXXOOOO', scope: { regions: ['cape'] },
    text: 'CPS waters are open 1 Sep to 31 May (CPS rule; confirm on the CPS Rules page).' },
  { regulationId: 'za_elf_closure', species: ['elf'], mask: 'OOOOOOOOOXXO', scope: { countries: ['ZA'] },
    text: 'Elf (shad) closed 1 Oct to 30 Nov: you may not catch, possess, transport or sell them.' },
  { regulationId: 'za_galjoen_closure', species: ['galjoen'], mask: 'XXOOOOOOOCXX', scope: { countries: ['ZA'] },
    text: 'Galjoen closed 15 Oct to the last day of February.' },
  { regulationId: 'na_zambezi_chobe_closure', species: ['*'], mask: 'XXOOOOOOOOOX', scope: { regions: ['na_zambezi'] },
    text: 'Zambezi and Chobe closed 1 Dec to 28 Feb every year (Government Gazette 15 Dec 2016).' },
  { regulationId: 'na_kob_closure_pelican', species: ['kob'], mask: 'XXXOOOOOOOOO', scope: { waterIds: ['pelican_point'] },
    text: 'No kob harvest January to March in the Pelican Point area.' },
  { regulationId: 'bw_fish_protection_2016', species: ['*'], mask: 'XXOOOOOOOOOO', scope: { countries: ['BW'] },
    text: 'Open season 1 Mar to 31 Dec; fishing from 1 Jan to the end of February is an offence (Fish Protection Regulations 2016, reg. 12).' },
  { regulationId: 'zm_annual_ban', species: ['*'], mask: 'XXOOOOOOOOOX', scope: { regions: ['zm_upper_zambezi', 'zm_lower_zambezi'] }, banner: 'zambia',
    text: 'All kinds of fishing are banned on major rivers including the Zambezi and Kafue from 1 December to 28 February. No sport-angling exemption has been published.' },
  { regulationId: 'ls_trout_closed_season', species: ['trout'], mask: 'OOOOCCCCOOOO', scope: { countries: ['LS'], waterTypes: ['river', 'stream'], exceptWaterIds: ['bokong', 'motsoele_camp'] }, conflict: true,
    text: 'Sources differ on the Lesotho trout closure (1 May to 31 Aug, or June to August).' },
  { regulationId: 'ls_motebong_licence', species: ['yf_smallmouth', 'yf_largemouth'], mask: 'COOOOOOOOOCC', scope: { countries: ['LS'], waterTypes: ['river', 'stream'], exceptWaterIds: ['bokong', 'motsoele_camp'] }, conflict: true,
    text: 'Motebong lists a river yellowfish closure from November to January; it conflicts with the Bokong camp season.' },
  { regulationId: 'zw_nyanga_trout_season', species: ['trout'], mask: 'OOOOOOCCCOOO', scope: { regions: ['zw_nyanga'] }, conflict: true,
    text: 'Sources differ on the Nyanga trout season (open November to May, or closed 1 Jul to 1 Oct). Confirm with ZimParks.' },
  { regulationId: 'mw_lake_closed_season', species: ['*'], mask: 'OOOOOOOOOOCC', scope: { regions: ['mw_lake'] }, conflict: true,
    text: 'Lake Malawi is closed 1 Nov to 31 Dec for small-scale fisheries; a hook-and-line exemption is not stated.' }
];
