# Fantasy Baseball Draft Assistant

A comprehensive fantasy baseball draft tool built for a 12-team keeper league with custom scoring. Features real-time Value Over Replacement (VOR) calculations, CSV import from FanGraphs/Steamer projections, and offline-capable draft tracking.

## Features

### ⚾ League Management
- Configurable league settings (12 teams, 25 rounds, straight draft)
- Keeper league support (up to 6 keepers per team, 3-year max)
- Custom scoring weights (34 stat categories: 17 hitting + 17 pitching)
- Season limits tracking (1,620 hitting games, 162 GS, 140 RP appearances)

### 📊 Player Projections
- CSV import from FanGraphs, Steamer, or ATC projections
- Automatic fantasy points calculation based on custom scoring
- Points-per-game efficiency metrics
- Dynamic VOR (Value Over Replacement) calculations

### 🎯 Draft Tools
- Real-time draft board for straight draft format
- Top available players by VOR
- Position scarcity alerts
- Recent picks tracking
- Undo functionality
- Offline-capable (all data stored in localStorage)

### 📈 Analysis Tools
- Value gaps: Players undervalued by ADP vs. your league's scoring
- Efficiency sleepers: High PPG players with limited playing time
- Top starting pitchers and closers rankings
- Breakout/decline trend analysis

### 💾 Data Export
- Export draft results to CSV
- Export all player rankings
- Export team summaries and projected standings

## Tech Stack

- **React 18** + **TypeScript** - Type-safe component library
- **Vite** - Fast build tool and dev server
- **Tailwind CSS v4** - Utility-first styling
- **React Router v6** - Client-side routing
- **PapaParse** - CSV parsing for player projections
- **localStorage** - Offline data persistence

## Getting Started

### Prerequisites
- Node.js 20+ and npm

### Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Usage

### 1. League Setup
1. Navigate to **Setup** page
2. Enter league name and configure teams
3. Customize scoring weights if needed (defaults provided)
4. Save team names and owners

### 2. Import Players
1. Go to **Import Players** page
2. Upload CSV files from FanGraphs/Steamer:
   - **Hitters CSV**: Must include columns like Name, Team, G, AB, H, 2B, 3B, HR, R, RBI, BB, HBP, SB, CS, SO
   - **Pitchers CSV**: Must include Name, Team, G, GS, IP, K (or SO), W, L, SV, BS, ER, H, BB, HB
3. The app automatically calculates fantasy points and VOR

### 3. Draft
1. Navigate to **Draft Board**
2. Search/filter available players by position
3. Click a player to draft them to the current team
4. VOR recalculates automatically after each pick
5. Use undo button to reverse mistakes

### 4. Analysis
- View value gaps (custom scoring vs. ADP)
- Find efficiency sleepers
- Review top pitchers and closers
- Export data for offline analysis

## Custom Scoring System

### Hitting (17 categories)
- **Base hits:** H (+1)
- **Extra bases:** 2B (+1 bonus), 3B (+2 bonus), HR (+3 bonus) *stacked on top of H*
- **Counting stats:** R (+1), RBI (+1), BB (+1), HBP (+1), SF (+1), SH (+1), AOF (+1)
- **Speed:** SB (+2), CS (-1)
- **Penalties:** SO (-1), E (-1), GIDP (-1)
- **Rare:** CYC (+5)

### Pitching (17 categories)
- **IP:** +3 per inning (handles fractional notation: 180.1 = 180⅓)
- **High value:** W (+10), SV (+10), SHO (+10), CG (+5), NH (+20), PG (+30)
- **Strikeouts:** K (+1)
- **Penalties:** L (-5), BS (-5), ER (-1), H (-1), BB (-1), HB (-1), WP (-1), BK (-1), E (-1)

**Strategic Note:** Workhorse starting pitchers are premium assets due to IP×3 + W×10 scoring.

## Season Limits

- **Hitting:** 1,620 games max, 9,999 AB max
- **Pitching:** 162 GS max, 140 RP appearances max

Points-per-game efficiency is as important as total points due to these caps.

## GitHub Pages Deployment

This app is configured for GitHub Pages deployment:

1. Push code to GitHub repository
2. Enable GitHub Pages in repository settings (Source: GitHub Actions)
3. GitHub Actions will automatically build and deploy on push to `main`
4. Access at `https://[username].github.io/fantasyBB/`

## Project Structure

```
src/
├── components/       # React components
│   ├── draft/       # Draft board components
│   ├── layout/      # Header, Navigation
│   ├── recommendations/  # VOR rankings, value gaps
│   └── analysis/    # Sleeper finder, pitching advisor
├── context/         # React Context providers
│   ├── LeagueContext.tsx
│   ├── PlayerContext.tsx
│   └── DraftContext.tsx
├── pages/           # Route pages
│   ├── SetupPage.tsx
│   ├── ImportPage.tsx
│   ├── DraftPage.tsx
│   ├── AnalysisPage.tsx
│   └── ExportPage.tsx
├── types/           # TypeScript definitions
├── utils/           # Utility functions
│   ├── scoring/     # Fantasy point calculators
│   ├── calculations/  # VOR engine
│   ├── parsers/     # CSV import
│   └── helpers/     # localStorage, constants
└── App.tsx          # Main app component
```

## Contributing

This is a personal project for a specific fantasy league. Feel free to fork and adapt for your own league's scoring system.

## License

MIT

## Credits

Built with ⚾ by [Claude Code](https://claude.com/claude-code)
