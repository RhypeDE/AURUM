/* AURUM — pure accounting and validation. No network dependencies. */
const Core = (() => {
  const statuses = ['pending', 'won', 'lost', 'void'];
  const sportOptions = ['Fußball','Basketball','Handball','Eishockey','Tennis','E-Sport','Sonstiges'];
  // Two-decimal currencies; amounts stay exact in hundredths, with no FX conversion.
  const currencies = [['EUR','Euro'],['USD','US-Dollar'],['GBP','Britisches Pfund'],['CHF','Schweizer Franken'],['CAD','Kanadischer Dollar'],['AUD','Australischer Dollar'],['PLN','Polnischer Złoty'],['SEK','Schwedische Krone'],['NOK','Norwegische Krone'],['DKK','Dänische Krone']].map(([code,label])=>({code,label}));
  const defaultStakePresetsCents = [500,1000,1500,2000,2500,5000,10000,25000,50000];
  const validStakePresets = values => Array.isArray(values)&&values.length<=12&&values.every(value=>Number.isSafeInteger(value)&&value>=1&&value<=100000000)&&new Set(values).size===values.length;
  const isCurrency = code => currencies.some(item=>item.code===code);
  const sports = [...sportOptions,'NBA','Kombi'];
  const themes = [
    ['gold','Gold','#e5c27c'],['yellow','Gelb','#f2d86c'],['orange','Orange','#f3b07b'],
    ['red','Rot','#f29a9a'],['pink','Rosa','#efa6ce'],['purple','Lila','#c1a6f5'],
    ['blue','Blau','#98baff'],['cyan','Cyan','#8dd9f0'],['teal','Türkis','#83d5cb'],
    ['green','Grün','#95d4ad'],['lime','Limette','#c3d987'],['brown','Braun','#cba885'],
    ['gray','Grau','#b9c1cf'],['white','Weiß','#f0f2f6']
  ].map(([id,label,color])=>({id,label,color}));
  const sportLabel = sport => sport === 'NBA' ? 'Basketball' : sport;
  const isBasketball = sport => sportLabel(sport) === 'Basketball';
  // Keep the stored keys compatible with existing journals and combo legs.
  const marketLabel = market => market === 'Sieger' ? '1x2' : market === 'PRA' ? 'PAR' : market;
  function selectionLabel(bet) {
    const selection = String(bet.selection ?? '');
    return bet.market === 'PRA' || (!bet.market && /^(über|over|unter|under)\s+[+−-]?\d.*\bPRA$/i.test(selection))
      ? selection.replace(/\bPRA\b/g, 'PAR') : selection;
  }
  // Curated statistical player markets; see PLAYER_MARKETS.md for primary sources.
  const playerMarkets = Object.freeze({
    'Fußball': ['Tore','Assists','Schüsse','Schüsse aufs Tor','Pässe','Tackles'],
    'Basketball': ['Punkte','Rebounds','Assists','PRA','Assists + Rebounds','Dreier','Steals','Blocks','Ballverluste'],
    'Handball': ['Tore'],
    'Eishockey': ['Tore','Assists','Scorerpunkte','Schüsse aufs Tor','Torwartparaden','Powerplay-Punkte','Geblockte Schüsse'],
    'Tennis': ['Asse','Doppelfehler'],
    'E-Sport': ['Kills','Headshots'],
    'Sonstiges': []
  });
  function marketsFor(sport, eventType) {
    const player = playerMarkets[sportLabel(sport)] || [];
    if(eventType==='player') return [...player];
    const match = isBasketball(sport) ? ['Sieger','Handicap','Gesamtpunkte']
      : sport==='Tennis' ? ['Sieger','Handicap','Gesamtspiele']
      : sport==='E-Sport' ? ['Sieger','Handicap','Gesamtrunden']
      : sport==='Sonstiges' ? ['Sieger','Handicap','Gesamtpunkte','Gesamttore']
      : ['Sieger','Handicap','Gesamttore'];
    // Undefined context is used only for loading/validating historical journals.
    return eventType==='match' ? match : [...new Set([...match,...player])];
  }
  function marketForSport(sport, preferred = '', eventType) {
    const options=marketsFor(sport,eventType);
    if(options.includes(preferred))return preferred;
    return eventType===undefined && isBasketball(sport) ? 'Punkte' : options[0] || '';
  }
  function decimal(value, places = 2) {
    const text = String(value).trim().replace(',', '.');
    if (!new RegExp('^\\d+(?:\\.\\d{1,' + places + '})?$').test(text)) return null;
    const [whole, fraction = ''] = text.split('.');
    const result = Number(whole) * 10 ** places + Number(fraction.padEnd(places, '0'));
    return Number.isSafeInteger(result) ? result : null;
  }
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return !isNaN(date) && date.toISOString().slice(0, 10) === value && value >= '1900-01-01' && value <= '2200-12-31';
  }
  function signedDecimal(value, places = 2) {
    const text = String(value).trim().replaceAll('−','-').replace(/^\+/, '');
    const negative = text.startsWith('-');
    const result = decimal(negative ? text.slice(1) : text, places);
    return result === null ? null : negative ? -result : result;
  }
  function eventMetadata(raw) {
    if(raw.eventType===undefined) {
      if(raw.homeTeam!==undefined||raw.awayTeam!==undefined)throw new Error('Bitte Spielwette oder Spielerwette auswählen.');
      return {};
    }
    if(raw.type==='combo')throw new Error('Ein Kombischein hat keinen eigenen Wettbezug.');
    if(!['match','player'].includes(raw.eventType))throw new Error('Bitte Spielwette oder Spielerwette auswählen.');
    if(raw.eventType==='player') {
      if(raw.homeTeam||raw.awayTeam)throw new Error('Eine Spielerwette enthält keine Heim-/Auswärtsmannschaft.');
      return {eventType:'player'};
    }
    if(typeof raw.homeTeam!=='string'||typeof raw.awayTeam!=='string')throw new Error('Bitte Heim- und Auswärtsmannschaft eintragen.');
    const homeTeam=raw.homeTeam.trim(),awayTeam=raw.awayTeam.trim();
    if(!homeTeam||!awayTeam)throw new Error('Bitte Heim- und Auswärtsmannschaft eintragen.');
    if(homeTeam.length>176||awayTeam.length>176||(homeTeam+' - '+awayTeam).length>180)throw new Error('Die Begegnung darf zusammen höchstens 180 Zeichen enthalten.');
    if(raw.type==='combo'||(String(raw.event??'').trim()&&String(raw.event).trim()!==homeTeam+' - '+awayTeam))throw new Error('Begegnung und Mannschaften stimmen nicht überein.');
    return {eventType:'match',homeTeam,awayTeam};
  }
  function eventParts(raw={}) {
    if(raw.eventType==='match')return {kind:'match',home:raw.homeTeam||'',away:raw.awayTeam||'',explicit:true};
    if(raw.eventType==='player')return {kind:'player',name:raw.event||'',explicit:true};
    // Legacy values are inferred only for an unambiguous spaced separator.
    const props=[...new Set(Object.values(playerMarkets).flat())];
    if(!props.includes(raw.market)&&!(isBasketball(raw.sport)&&/(punkte|points|rebounds|assists|par|pra|dreier)/i.test((raw.market||'')+' '+(raw.selection||'')))) {
      const parts=String(raw.event||'').split(/\s+[-–—]\s+/u);
      if(parts.length===2&&parts.every(x=>x.trim()))return {kind:'match',home:parts[0].trim(),away:parts[1].trim(),explicit:false};
    }
    return {kind:'player',name:raw.event||'',explicit:false};
  }
  function validateSingleBet(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Ungültiger Wettdatensatz.');
    const metadata=eventMetadata(raw);
    const event=metadata.eventType==='match'?metadata.homeTeam+' - '+metadata.awayTeam:String(raw.event ?? '').trim();
    const selection = String(raw.selection ?? '').trim();
    const odds = decimal(raw.odds, 4);
    const stake = raw.stakeCents;
    if (!validDate(raw.date)) throw new Error('Bitte ein gültiges Datum zwischen 1900 und 2200 wählen.');
    if (!event || event.length > 180) throw new Error('Die Begegnung benötigt 1 bis 180 Zeichen.');
    if (!selection || selection.length > 180) throw new Error('Die Auswahl benötigt 1 bis 180 Zeichen.');
    if (!sports.includes(raw.sport)) throw new Error('Ungültige Sportart.');
    if (!statuses.includes(raw.status)) throw new Error('Ungültiger Wettstatus.');
    if (!Number.isInteger(stake) || stake < 1 || stake > 100000000) throw new Error('Der Einsatz muss zwischen 0,01 und 1.000.000 in deiner Journalwährung liegen.');
    if (odds === null || odds < 10000 || odds > 10000000) throw new Error('Die Dezimalquote muss zwischen 1,00 und 1.000,00 liegen (maximal 4 Nachkommastellen).');
    const bookmaker = String(raw.bookmaker ?? '').trim();
    const notes = String(raw.notes ?? '').trim();
    if (bookmaker.length > 80 || notes.length > 2000) throw new Error('Buchmacher oder Notiz ist zu lang.');
    if (typeof raw.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(raw.id)) throw new Error('Ungültige Wett-ID.');
    const market = String(raw.market ?? '').trim();
    const side = raw.side ?? 'none';
    const line = String(raw.line ?? '').trim().replace(',', '.').replaceAll('−','-');
    if (market.length > 80) throw new Error('Der Wettmarkt darf höchstens 80 Zeichen enthalten.');
    if (!['none','over','under'].includes(side)) throw new Error('Ungültige Über-/Unter-Auswahl.');
    if (line && (signedDecimal(line,3) === null || Math.abs(signedDecimal(line,3)) > 100000000)) throw new Error('Bitte eine gültige Linie mit maximal 3 Nachkommastellen eingeben.');
    if (side !== 'none' && (!market || !line)) throw new Error('Für Über/Unter bitte einen Markt und eine Linie angeben.');
    const profitOverrideCents = raw.profitOverrideCents ?? null;
    if (profitOverrideCents !== null && (!Number.isSafeInteger(profitOverrideCents) || Math.abs(profitOverrideCents) > 100000000000)) throw new Error('Die manuelle Profitangabe ist ungültig.');
    if (profitOverrideCents !== null && !['won','lost'].includes(raw.status)) throw new Error('Manueller Profit ist nur bei gewonnenen oder verlorenen Wetten möglich.');
    return { ...metadata, type: 'single', id: raw.id, date: raw.date, event, selection, sport: raw.sport, status: raw.status,
      stakeCents: stake, odds: String(odds / 10000), bookmaker, notes, market, side, line, profitOverrideCents,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString() };
  }
  const schemaVersion = 5, maxLegs = 20;
  // The concrete pick stays in the existing selection string: older versions
  // can retain it without understanding a new field or schema.
  function chosenTip(bet) {
    if(!['Sieger','Handicap'].includes(bet.market)) return '';
    const selection=String(bet.selection ?? '').trim();
    if(!selection || /^(sieger|1x2|moneyline|winner|handicap)(?:\s+[+−-]?\d+(?:[.,]\d+)?)?$/i.test(selection)) return '';
    if(/^(über|over|unter|under)\s+[+−-]?\d/i.test(selection)) return '';
    if(bet.market === 'Handicap') {
      const line=String(bet.line ?? '').replace(',','.').replace('−','-');
      if(line && signedDecimal(selection,3) === signedDecimal(line,3)) return '';
      const suffix=/^(.*?)\s+([+−-]?\d+(?:[.,]\d+)?)$/.exec(selection);
      if(line && suffix && signedDecimal(suffix[2],3) === signedDecimal(line,3)) return suffix[1].trim();
    }
    return selection;
  }
  function handicapLine(line) {
    const parsed=signedDecimal(line,3);
    return parsed === null ? String(line).trim() : new Intl.NumberFormat('de-DE',{maximumFractionDigits:3,signDisplay:'exceptZero'}).format(parsed/1000);
  }
  function pickSelection(market,side,line,choice='') {
    const pick=String(choice).trim();
    if(market==='Sieger') return pick || 'Sieger';
    if(market==='Handicap') return [pick || 'Handicap',line ? handicapLine(line) : ''].filter(Boolean).join(' ');
    return side==='none'?[marketLabel(market),line].filter(Boolean).join(' '):[side==='over'?'Über':'Unter',line,marketLabel(market)].filter(Boolean).join(' ');
  }
  function validateLeg(raw) {
    if (!raw || typeof raw !== 'object' || raw.legs !== undefined || (raw.type && raw.type !== 'single')) throw new Error('Ein Kombi-Tipp darf keine weitere Kombi enthalten.');
    const b = validateSingleBet({...raw,type:'single',date:'2000-01-01',stakeCents:1,profitOverrideCents:null});
    if(b.sport === 'Kombi') throw new Error('Bitte je Tipp eine Sportart auswählen.');
    const markets=marketsFor(b.sport);
    if(!markets.includes(b.market)) throw new Error('Bitte einen passenden Wettmarkt für jeden Tipp auswählen.');
    if(b.market!=='Sieger'&&!b.line) throw new Error('Bitte die Linie für jeden Handicap-/Über-/Unter-Tipp eintragen.');
    const straight=b.market==='Sieger'||b.market==='Handicap';
    if(straight?b.side!=='none':b.side==='none') throw new Error('Bitte eine passende Über-/Unter-Richtung je Tipp auswählen.');
    return {...(b.eventType?{eventType:b.eventType,...(b.eventType==='match'?{homeTeam:b.homeTeam,awayTeam:b.awayTeam}:{})}:{}),...Object.fromEntries(['id','event','selection','sport','status','odds','market','side','line'].map(key=>[key,b[key]]))};
  }
  function comboOdds(legs, mode = 'auto', manualOdds = '', precision = 4) {
    if(![2,4].includes(precision))throw new Error('Ungültige Genauigkeit der Kombi-Quote.');
    const manual = mode === 'manual' ? decimal(manualOdds,4) : null;
    if(mode === 'manual' && (manual === null || manual < 10000 || manual > 10000000)) throw new Error('Bitte eine Gesamtquote zwischen 1,00 und 1.000,00 angeben.');
    const active = legs.filter(leg=>leg.status !== 'void');
    if(!active.length) return '1';
    if(mode === 'manual') return String(manual/10000);
    // Multiply the exact decimal factors, then round the final quote once.
    let numerator = 1n, denominator = 1n;
    active.forEach((leg,index)=>{const units=decimal(leg.odds,4);if(units===null||units<10000||units>10000000)throw new Error('Bitte bei jedem aktiven Tipp eine Quote zwischen 1,00 und 1.000,00 eingeben.');numerator *= BigInt(units);if(index)denominator *= 10000n;});
    if(precision===2)denominator*=100n;
    const scaled = (numerator + denominator/2n) / denominator;
    if(scaled > (precision===2?100000n:10000000n)) throw new Error('Die Gesamtquote überschreitet 1.000,00. Bitte die Tipps bzw. Buchmacherquote prüfen.');
    return String(Number(scaled)/(precision===2?100:10000));
  }
  function comboStatus(legs) {
    if(legs.some(leg=>leg.status === 'lost')) return 'lost';
    if(legs.every(leg=>leg.status === 'void')) return 'void';
    if(legs.some(leg=>leg.status === 'pending')) return 'pending';
    return 'won';
  }
  function validateCombo(raw) {
    if(!Array.isArray(raw.legs) || raw.legs.length < 2 || raw.legs.length > maxLegs) throw new Error('Eine Kombi benötigt 2 bis 20 Tipps.');
    const legs = raw.legs.map(validateLeg);
    if(new Set(legs.map(leg=>leg.id)).size !== legs.length) throw new Error('Die Kombi enthält doppelte Tipp-IDs.');
    const oddsMode = raw.oddsMode ?? 'auto', settlementMode = raw.settlementMode ?? 'auto';
    if(!['auto','manual'].includes(oddsMode) || !['auto','cashout'].includes(settlementMode)) throw new Error('Ungültige Kombi-Abrechnung.');
    const manualOdds = oddsMode === 'manual' ? String(decimal(raw.manualOdds,4)/10000) : '';
    const oddsPrecision=raw.oddsPrecision??4;
    const odds = comboOdds(legs,oddsMode,raw.manualOdds,oddsPrecision);
    const status = settlementMode === 'cashout' ? raw.status : comboStatus(legs);
    if(settlementMode === 'cashout' && (!['won','lost'].includes(status) || !Number.isSafeInteger(raw.profitOverrideCents))) throw new Error('Für einen Cashout bitte W/L und den Nettoprofit eintragen.');
    if(settlementMode === 'auto' && raw.profitOverrideCents != null) throw new Error('Manueller Kombi-Profit benötigt die Abrechnung Cashout.');
    const common = validateSingleBet({...raw,event:String(raw.event ?? '').trim() || `Kombi · ${legs.length} Tipps`,sport:'Kombi',selection:`${legs.length} Tipps`,market:'Kombi',side:'none',line:'',odds,status,profitOverrideCents:settlementMode === 'cashout' ? raw.profitOverrideCents : null});
    return {...common,type:'combo',legs,oddsMode,manualOdds,settlementMode,...(oddsPrecision===2?{oddsPrecision:2}:{})};
  }
  function validateBet(raw) {
    if(!raw || typeof raw !== 'object') throw new Error('Ungültiger Wettdatensatz.');
    if(raw.type === 'combo') return validateCombo(raw);
    if((raw.type && raw.type !== 'single') || raw.legs !== undefined) throw new Error('Unbekannter Wettschein-Typ.');
    return validateSingleBet(raw);
  }
  function profit(bet) {
    if (['won','lost'].includes(bet.status) && Number.isSafeInteger(bet.profitOverrideCents)) return bet.profitOverrideCents;
    if (bet.status === 'lost') return -bet.stakeCents;
    if (bet.status !== 'won') return 0;
    const scale = BigInt(decimal(bet.odds, 4));
    return Number((BigInt(bet.stakeCents) * (scale - 10000n) + 5000n) / 10000n);
  }
  function stats(bets) {
    const result = { total: bets.length, won: 0, lost: 0, pending: 0, void: 0, profit: 0, stake: 0, settledStake: 0, pendingStake: 0, winrate: null, roi: null };
    for (const bet of bets) {
      result[bet.status]++;
      result.stake += bet.stakeCents;
      result.profit += profit(bet);
      if (bet.status === 'won' || bet.status === 'lost') result.settledStake += bet.stakeCents;
      if (bet.status === 'pending') result.pendingStake += bet.stakeCents;
    }
    const decided = result.won + result.lost;
    if (decided) result.winrate = result.won / decided * 100;
    if (result.settledStake) result.roi = result.profit / result.settledStake * 100;
    return result;
  }
  function days(bets) {
    const groups = {};
    for (const bet of bets) (groups[bet.date] ??= []).push(bet);
    return Object.fromEntries(Object.entries(groups).map(([date, items]) => [date, stats(items)]));
  }
  function monthStats(bets, prefix) {
    const selected = bets.filter(bet => bet.date.startsWith(prefix));
    const result = stats(selected);
    const daily = Object.values(days(selected));
    result.winningDays = daily.filter(day => day.profit > 0).length;
    result.losingDays = daily.filter(day => day.profit < 0).length;
    result.decidedDays = daily.filter(day => day.won + day.lost > 0).length;
    return result;
  }
  function rangeBounds(mode, options) {
    const {today,year,month,from='',to=''}=options;
    if(mode==='all')return {from:'',to:'',error:''};
    if(mode==='custom') {
      if(!validDate(from)||!validDate(to))return {from,to,error:'Bitte ein gültiges Von- und Bis-Datum wählen.'};
      if(from>to)return {from,to,error:'Das Von-Datum darf nicht nach dem Bis-Datum liegen.'};
      return {from,to,error:''};
    }
    if(mode==='7d'||mode==='30d') {
      const start=new Date(today+'T12:00:00Z');start.setUTCDate(start.getUTCDate()-(mode==='7d'?6:29));
      return {from:start.toISOString().slice(0,10),to:today,error:''};
    }
    if(mode==='year')return {from:today.slice(0,4)+'-01-01',to:today.slice(0,4)+'-12-31',error:''};
    if(mode==='month') {
      const prefix=`${year}-${String(month+1).padStart(2,'0')}`;
      const last=new Date(Date.UTC(year,month+1,0)).getUTCDate();
      return {from:prefix+'-01',to:prefix+'-'+String(last).padStart(2,'0'),error:''};
    }
    return {from:'',to:'',error:'Bitte einen gültigen Zeitraum wählen.'};
  }
  function profitSeries(bets) {
    const grouped=new Map();
    for(const bet of bets) {
      if(!['won','lost'].includes(bet.status))continue;
      const day=grouped.get(bet.date)||{date:bet.date,profit:0,won:0,lost:0};
      day.profit+=profit(bet);day[bet.status]++;grouped.set(bet.date,day);
    }
    let total=0;
    return [...grouped.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(day=>({...day,total:total+=day.profit}));
  }
  function validateBackup(input) {
    if (!input || input.app !== 'AURUM' || ![1,2,3,4,schemaVersion].includes(input.version) || !Array.isArray(input.bets)) throw new Error('Dies ist keine unterstützte AURUM-Sicherung.');
    if(input.stakePresetsCents!==undefined&&!validStakePresets(input.stakePresetsCents))throw new Error('Ungültige Einsatzfavoriten in der Sicherung.');
    const currency=input.currency??(input.version<4?'EUR':null);
    if(!isCurrency(currency)||(input.version<4&&currency!=='EUR'))throw new Error('Die Sicherung enthält keine gültige Journalwährung.');
    if (input.bets.length > 50000) throw new Error('Die Sicherung enthält zu viele Wetten (maximal 50.000).');
    if(input.version === 1 && input.bets.some(b=>b?.type === 'combo' || b?.legs !== undefined)) throw new Error('Kombis benötigen das AURUM-Datenformat 2.');
    if(input.version<5&&input.bets.some(b=>b?.oddsPrecision===2))throw new Error('Diese Kombi-Berechnung benötigt AURUM-Datenformat 5.');
    const bets = input.bets.map(validateBet);
    const ids = new Set(bets.map(bet => bet.id));
    if (ids.size !== bets.length) throw new Error('Die Sicherung enthält doppelte Wett-IDs.');
    return { app: 'AURUM', version: schemaVersion, currency, bets, ...(input.stakePresetsCents!==undefined?{stakePresetsCents:[...input.stakePresetsCents]}:{}), ...(Number.isSafeInteger(input.defaultStakeCents)&&input.defaultStakeCents>=1&&input.defaultStakeCents<=100000000?{defaultStakeCents:input.defaultStakeCents}:{}), accent: themes.some(theme=>theme.id===input.accent)?input.accent:'gold', language:input.language==='en'?'en':'de', updatedAt: new Date().toISOString() };
  }
  function csv(bets, options={}) {
    const currency=options.currency??'EUR';
    if(!isCurrency(currency))throw new Error('Die Sicherung enthält keine gültige Journalwährung.');
    const english=options.language==='en',translate=options.translate||((value)=>value);
    const headers = ['ID', 'Bilanzdatum', 'Sportart', 'Begegnung', 'Auswahl', 'Buchmacher', 'Einsatz_EUR', 'Dezimalquote', 'Status', 'Profit_EUR', 'Notiz'];
    const label = { won: 'Gewonnen', lost: 'Verloren', pending: 'Ausstehend', void: 'Storniert' };
    const safeCell = value => {
      let text = String(value ?? '');
      // Protect spreadsheet text cells from formula injection. Numeric columns remain numeric.
      if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };
    const numeric=value=>english?value:value.replace('.',',');
    const rows = bets.map(bet => [safeCell(bet.id), bet.date, safeCell(translate(sportLabel(bet.sport))), safeCell(bet.event), safeCell(['Sieger','Handicap'].includes(bet.market)?selectionLabel(bet):translate(selectionLabel(bet))), safeCell(bet.bookmaker),
      numeric((bet.stakeCents / 100).toFixed(2)), numeric(String(bet.odds)), translate(label[bet.status]),
      numeric((profit(bet) / 100).toFixed(2)), safeCell(bet.notes), safeCell(translate(marketLabel(bet.market || ''))), safeCell(bet.side || 'none'),
      safeCell(bet.line || ''), bet.profitOverrideCents === null || bet.profitOverrideCents === undefined ? '' : numeric((bet.profitOverrideCents / 100).toFixed(2)), safeCell(translate(bet.type === 'combo' ? 'Kombi' : 'Einzel')), safeCell(bet.type === 'combo' ? JSON.stringify(bet.legs) : ''), safeCell(bet.oddsMode || ''), safeCell(bet.manualOdds || ''), safeCell(bet.settlementMode || '')]);
    headers.push('Wettmarkt','Richtung','Linie','Manueller_Profit_EUR','Wetttyp','Kombi_Tipps_JSON','Quotenmodus','Manuelle_Gesamtquote','Abrechnung');
    const englishHeaders=['ID','Date','Sport','Event','Selection','Bookmaker','Stake_EUR','Decimal_odds','Result','Profit_EUR','Notes','Market','Direction','Line','Profit_override_EUR','Bet_type','Combo_legs_JSON','Odds_mode','Manual_total_odds','Settlement'];
    const currencyHeaders=(english?englishHeaders:headers).map(value=>value.replace(/_EUR$/,'_'+currency));
    currencyHeaders.push(english?'Currency':'Währung');rows.forEach(row=>row.push(currency));
    return '\uFEFF' + [currencyHeaders, ...rows].map(row => row.join(';')).join('\r\n');
  }
  return { playerMarkets, eventMetadata, eventParts, defaultStakePresetsCents, validStakePresets, themes, currencies, isCurrency, sportOptions, sportLabel, isBasketball, marketLabel, selectionLabel, marketsFor, marketForSport, schemaVersion, maxLegs, chosenTip, handicapLine, pickSelection, comboOdds, comboStatus, validateLeg, statuses, sports, decimal, signedDecimal, validDate, validateBet, validateBackup, profit, stats, days, monthStats, rangeBounds, profitSeries, csv };
})();
if (typeof module !== 'undefined') module.exports = Core;
