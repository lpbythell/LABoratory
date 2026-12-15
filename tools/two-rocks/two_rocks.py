"""Two Rocks Talking About the Weather: the conversation that runs on the website.

Two stones, Pendle (Lancashire) and Valais (Val de Bagnes), exchange one message a day, made only of
what the weather does to them: sun, hours of rain, frost and damp. See the working note in the vault:
Pages/01 Sculpture/03 Two Rocks Talking about the Weather/Conversation/Two Rocks – working note.md

  python3 tools/two-rocks/two_rocks.py rebuild <weather-history.json>   start again from the record since 1980
  python3 tools/two-rocks/two_rocks.py daily                            add the days since the last exchange

'daily' is what the scheduled GitHub job runs once a day. It keeps the rocks' memory in state.json
(beside this file, not published) and writes docs/two-rocks/conversation.json, which the page draws.
"""
import json, math, random, sys, urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
STATE = HERE / 'state.json'
OUT = REPO / 'docs' / 'two-rocks' / 'conversation.json'
NAMES = ['Pendle', 'Valais']
PLACES = [(53.868, -2.298), (46.08, 7.21)]  # Pendle Hill; Val de Bagnes
SEED = 7


def perceive(tmax, tmin, rain_h, sun, rh):
    frost = 0.0
    if tmin is not None and tmin < 0:
        frost = min(1, -tmin / 8) * (1.0 if (tmax or 0) > 0 else 0.6)  # freeze and thaw cracks more than steady cold
    return [min(1, (sun or 0) / 28), min(1, (rain_h or 0) / 18), frost, min(1, max(0, ((rh or 0) - 50) / 50))]


def dist(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)) / len(a))


class Rock:
    def __init__(self, rng, saved=None):
        self.rng = rng
        saved = saved or {}
        self.words = saved.get('words', [])                                   # its own expressions
        self.meaning = {int(k): v for k, v in saved.get('meaning', {}).items()}  # what it takes the other's to mean
        self.recent = saved.get('recent', [])

    def save(self):
        return dict(words=self.words, meaning=self.meaning, recent=self.recent)

    def speak(self, feel, day):
        best = min(self.words, key=lambda w: dist(w['proto'], feel), default=None)
        if best is None or dist(best['proto'], feel) > 0.16:   # nothing familiar: a new expression
            best = {'id': len(self.words), 'proto': list(feel), 'uses': 0, 'born': day}
            self.words.append(best)
        best['uses'] += 1
        for k in range(4):                                     # lithic memory drifts a little with use
            best['proto'][k] += 0.03 * (feel[k] - best['proto'][k])
        return best

    def listen(self, word, sender_feel, own_feel):
        guess = self.meaning.setdefault(word['id'], list(own_feel))  # first guess: 'you must feel what I feel'
        understood = max(0.0, 1 - dist(guess, sender_feel) / 0.3)
        for k in range(4):                                     # it projects itself onto the other every day...
            guess[k] += 0.008 * (own_feel[k] - guess[k])
        if self.rng.random() < 0.008 + 0.02 * min(word['uses'], 40) / 40:   # ...and only rarely does the other come through
            for k in range(4):
                guess[k] += 0.3 * (sender_feel[k] - guess[k])
        self.recent = (self.recent + [round(understood, 3)])[-365:]
        return understood


def load():
    s = json.loads(STATE.read_text())
    rng = random.Random()
    v, internal, g = s['rng']
    rng.setstate((v, tuple(internal), g))
    rocks = [Rock(rng, r) for r in s['rocks']]
    return s, rng, rocks


def save(s, rng, rocks):
    v, internal, g = rng.getstate()
    s['rng'] = [v, list(internal), g]
    s['rocks'] = [r.save() for r in rocks]
    STATE.write_text(json.dumps(s, separators=(',', ':')))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(dict(start=s['start'], last=s['last'], names=NAMES, days=s['days'], latest=s['latest'][-14:]),
                              separators=(',', ':')))


def exchange(s, rocks, day, weather):
    """One day: the rock whose turn it is speaks; the other listens. weather = [[tmax,tmin,rain_h,sun,rh], ...] per rock."""
    sender = len(s['days']) % 2
    feel = [perceive(*w) for w in weather]
    word = rocks[sender].speak(feel[sender], day)
    understood = rocks[1 - sender].listen(word, feel[sender], feel[1 - sender])
    r = lambda v, d=2: None if v is None else round(v, d)
    s['days'].append([sender] + [r(x) for x in feel[sender]] + [r(understood), 1 if word['born'] == day else 0])
    w = weather[sender]
    s['latest'] = (s['latest'] + [dict(date=day, sender=sender, S=r(w[3], 1), W=r(w[2], 0), F=r(w[1], 1), H=r(w[4], 0))])[-14:]
    s['last'] = day


def rebuild(history):
    data = json.loads(Path(history).read_text())
    rng = random.Random(SEED)
    rocks = [Rock(rng), Rock(rng)]
    dd = [d['daily'] for d in data]
    s = dict(start=dd[0]['time'][0], last=None, days=[], latest=[])
    cols = ['temperature_2m_max', 'temperature_2m_min', 'precipitation_hours', 'shortwave_radiation_sum', 'relative_humidity_2m_mean']
    for i, day in enumerate(dd[0]['time']):
        exchange(s, rocks, day, [[d[c][i] for c in cols] for d in dd])
    save(s, rng, rocks)
    print(f"Rebuilt {len(s['days'])} days, {s['start']} to {s['last']}")


def recent_weather():
    """Daily values for the last fortnight, worked out from hourly readings (the same measures as the record)."""
    lat = ','.join(str(p[0]) for p in PLACES); lon = ','.join(str(p[1]) for p in PLACES)
    url = ('https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&past_days=14&forecast_days=1&timezone=GMT'
           '&hourly=temperature_2m,precipitation,shortwave_radiation,relative_humidity_2m' % (lat, lon))
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'lvboratory.com two rocks'}), timeout=60) as r:
        places = json.loads(r.read())
    days = {}
    for p, place in enumerate(places):
        h = place['hourly']
        for i, t in enumerate(h['time']):
            d = days.setdefault(t[:10], [[[], [], [], []] for _ in PLACES])[p]
            for k, key in enumerate(['temperature_2m', 'precipitation', 'shortwave_radiation', 'relative_humidity_2m']):
                if h[key][i] is not None: d[k].append(h[key][i])
    out = {}
    for day, per in days.items():
        if any(len(x[0]) < 24 for x in per): continue   # only whole days
        out[day] = [[max(t), min(t), sum(1 for x in pr if x >= 0.1), sum(sw) * 3600 / 1e6, sum(rh) / len(rh)] for t, pr, sw, rh in per]
    return out


def daily():
    s, rng, rocks = load()
    today = datetime.now(timezone.utc).date().isoformat()
    added = 0
    for day, weather in sorted(recent_weather().items()):
        if day > s['last'] and day < today:
            exchange(s, rocks, day, weather); added += 1
    if added:
        save(s, rng, rocks)
    print(f"{added} new exchange(s); last {s['last']}")


if __name__ == '__main__':
    if sys.argv[1:2] == ['rebuild']:
        rebuild(sys.argv[2])
    elif sys.argv[1:2] == ['daily']:
        daily()
    else:
        print(__doc__)
