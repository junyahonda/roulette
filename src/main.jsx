import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  colorOf, COLUMNS, DOZENS, drawNumber, NUMBERS, OUTSIDE, settle, spinDate, STARTING_BALANCE, STRAIGHTS, summarize, WHEEL,
} from './roulette.mjs'
import './style.css'

const STORAGE_KEY = 'joomya-roulette-v1'
const CHIPS = [1, 5, 10, 25, 100]
const format = new Intl.NumberFormat('en').format
const signed = amount => amount > 0 ? `+${format(amount)}` : format(amount)
const chipUnit = amount => Math.abs(amount) === 1 ? 'chip' : 'chips'
const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const initial = { balance: STARTING_BALANCE, spins: [] }
const arc = 360 / WHEEL.length
const currentView = () => window.location.hash === '#history' ? 'history' : 'table'

function loadGame(fallback = initial) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Number.isSafeInteger(saved?.balance) && saved.balance >= 0 && Array.isArray(saved.spins)) {
      return saved
    }
  } catch {
    return fallback
  }
  return initial
}

function Pocket({ number }) {
  return <span className={`pocket ${colorOf(number)}`}>{number}</span>
}

function Wheel({ rotation }) {
  return <div className="wheel-frame" aria-hidden="true">
    <svg className="wheel" viewBox="0 0 200 200" style={{ transform: `rotate(${rotation}deg)` }}>
      <circle cx="100" cy="100" r="99" fill="#d0ac63" />
      {WHEEL.map((number, index) => <g key={number} transform={`rotate(${index * arc} 100 100)`}>
        <path className={`slot ${colorOf(number)}`} d="M100 100 L92 4 A96 96 0 0 1 108 4 Z" />
        <text x="100" y="17" textAnchor="middle">{number}</text>
      </g>)}
      <circle cx="100" cy="100" r="69" fill="#28372e" stroke="#d0ac63" strokeWidth="3" />
      <circle cx="100" cy="100" r="52" fill="#17251d" stroke="#6d6347" />
      <path d="M100 58l10 32 32 10-32 10-10 32-10-32-32-10 32-10z" fill="#b59558" />
      <circle cx="100" cy="100" r="12" fill="#eed599" stroke="#332d20" strokeWidth="2" />
    </svg>
    <span className="pointer" />
  </div>
}

function BetButton({ bet, label = bet.label, caption = bet.label, style, className = '', amount, disabled, onBet }) {
  return <button
    className={`bet ${className}${amount ? ' staked' : ''}`}
    style={style}
    disabled={disabled}
    aria-label={`Bet on ${label}${amount ? `, ${amount} ${chipUnit(amount)} wagered` : ''}`}
    onClick={() => onBet(bet.id)}
  >
    <span>{caption}</span>
    {amount > 0 && <span className="bet-token" aria-hidden="true">{format(amount)}</span>}
  </button>
}

function BettingTable({ amounts, disabled, onBet }) {
  const props = bet => ({ bet, amount: amounts[bet.id], disabled, onBet })
  return <div className="felt">
    <div className="grid numbers">
      {STRAIGHTS.map((bet, n) => <BetButton key={bet.id} {...props(bet)}
        className={colorOf(n)}
        style={n ? { '--column': Math.floor((n - 1) / 3) + 2, '--row': 3 - (n - 1) % 3 } : undefined}
      />)}
    </div>
    <div className="grid specials">
      {COLUMNS.map((bet, i) => <BetButton key={bet.id} {...props(bet)}
        label={`column ${i + 1} (${bet.numbers.slice(0, 3).join(', ')} and every third number through ${bet.numbers.at(-1)})`}
        caption={`${bet.numbers.slice(0, 2).join(', ')}… · 2:1`}
      />)}
    </div>
    <div className="grid specials">{DOZENS.map(bet => <BetButton key={bet.id} {...props(bet)} />)}</div>
    <div className="grid outside">
      {OUTSIDE.map(bet => <BetButton key={bet.id} {...props(bet)} className={['red', 'black'].includes(bet.id) ? bet.id : ''} />)}
    </div>
  </div>
}

function SpinTime({ timestamp }) {
  const date = spinDate(timestamp)
  return <small>{date ? <time dateTime={date.toISOString()}>{dateTime.format(date)}</time> : 'Time unavailable'}</small>
}

function History({ spins, onClear }) {
  const { frequency, colors, parity, hot, cold } = summarize(spins)
  const stats = [['red', 'Red', colors.red], ['black', 'Black', colors.black], ['green', 'Green', colors.green],
    ['odd', 'Odd', parity.odd], ['even', 'Even', parity.even]]
  return <section className="panel history" aria-labelledby="history-title">
    <div className="section-head">
      <div>
        <p className="kicker">THE SCORECARD</p>
        <h2 id="history-title">Spin history</h2>
      </div>
      <button className="quiet" disabled={!spins.length} onClick={onClear}>Clear history</button>
    </div>
    <div className="total"><strong>{format(spins.length)}</strong> {spins.length === 1 ? 'spin' : 'spins'} recorded</div>
    <dl className="stats">
      {stats.map(([key, label, value]) => <div key={key}><dt><i className={key} />{label}</dt><dd>{format(value)}</dd></div>)}
    </dl>
    <div className="trend">
      {[['Hot numbers', hot], ['Cold numbers', cold]].map(([label, values]) => <div key={label}>
        <h3>{label}</h3>
        <div className="trend-pockets">{values.length ? values.map(number => <Pocket key={number} number={number} />) : '—'}</div>
      </div>)}
    </div>
    <p className="hint">Every spin is independent. Past results don’t change the next spin’s odds.</p>
    <h3>Past spins</h3>
    {spins.length ? <div className="past-spins-scroll" role="region" aria-label="Past spins" tabIndex={0}>
      <ol className="past-spins">
        {[...spins].reverse().map((spin, index) => <li key={spins.length - index}>
          <Pocket number={spin.number} />
          <span><strong>{colorOf(spin.number)}</strong><SpinTime timestamp={spin.at} /></span>
          <span className={`net ${spin.net > 0 ? 'up' : spin.net < 0 ? 'down' : ''}`}>{signed(spin.net)} {chipUnit(spin.net)}</span>
        </li>)}
      </ol>
    </div> : <p className="empty">No spins yet. Play a round to start your history.</p>}
    <h3>Pocket frequency</h3>
    <dl className="frequency">
      {NUMBERS.map(n => <div key={n}><dt><Pocket number={n} /></dt><dd>{format(frequency[n])}</dd></div>)}
    </dl>
  </section>
}

function App() {
  const [game, setGame] = useState(loadGame)
  const [view, setView] = useState(currentView)
  const [chip, setChip] = useState(10)
  const [bets, setBets] = useState([])
  const [result, setResult] = useState(() => game.spins.at(-1))
  const [rotation, setRotation] = useState(() => -(WHEEL.indexOf(result?.number ?? 0) * arc))
  const [spinning, setSpinning] = useState(false)
  const timer = useRef()
  const stage = useRef(null)
  const stake = bets.reduce((sum, bet) => sum + bet.amount, 0)
  const available = game.balance - stake
  const amounts = bets.reduce((totals, { id, amount }) => ({ ...totals, [id]: (totals[id] ?? 0) + amount }), {})

  useEffect(() => {
    function syncGame(event) {
      if (event.storageArea !== localStorage || (event.key !== STORAGE_KEY && event.key !== null)) return
      const saved = loadGame()
      setGame(saved)
      setBets(current => current.reduce((sum, bet) => sum + bet.amount, 0) <= saved.balance ? current : [])
    }
    window.addEventListener('storage', syncGame)
    return () => window.removeEventListener('storage', syncGame)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    const syncView = () => setView(currentView())
    window.addEventListener('popstate', syncView)
    window.addEventListener('hashchange', syncView)
    return () => {
      window.removeEventListener('popstate', syncView)
      window.removeEventListener('hashchange', syncView)
    }
  }, [])

  function saveGame(next) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
    setGame(next)
  }

  function addBet(id) {
    if (spinning) return
    setBets(current => current.reduce((sum, bet) => sum + bet.amount, 0) + chip <= game.balance
      ? [...current, { id, amount: chip }] : current)
  }

  function spin() {
    if (spinning || !stake) return
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    const { top, bottom } = stage.current.getBoundingClientRect()
    if (top < 0 || bottom > window.innerHeight) {
      stage.current.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })
    }
    const number = drawNumber()
    const { net } = settle(bets, number)
    const next = { number, net, at: Date.now() }
    setSpinning(true)
    setRotation(value => Math.ceil(value / 360) * 360 + 1440 - WHEEL.indexOf(number) * arc)
    timer.current = setTimeout(() => {
      const current = loadGame(game)
      if (current.balance >= stake) {
        saveGame({ balance: current.balance + net, spins: [...current.spins, next] })
        setResult(next)
      } else {
        setGame(current)
        const previousPocket = WHEEL.indexOf(result?.number ?? 0) * arc
        setRotation(value => Math.round((value + previousPocket) / 360) * 360 - previousPocket)
      }
      setBets([])
      setSpinning(false)
    }, reducedMotion ? 0 : 1050)
  }

  function resetBalance() {
    if (spinning) return
    if (!confirm(`Reset your balance to ${format(STARTING_BALANCE)} chips? Unspun bets will be cleared, but your spin history will be kept.`)) return
    setBets([])
    saveGame({ ...loadGame(game), balance: STARTING_BALANCE })
  }

  function clearHistory() {
    if (!confirm('Clear all recorded spins? Your chip balance won’t change.')) return
    saveGame({ ...loadGame(game), spins: [] })
    setResult(undefined)
    setRotation(0)
  }

  function navigate(next) {
    if (next === view) return
    const url = new URL(window.location.href)
    url.hash = next === 'history' ? 'history' : ''
    window.history.pushState(null, '', url)
    setView(next)
    window.scrollTo({ top: 0 })
  }

  return <>
    <header className="masthead">
      <div className="brand"><img src="/icon.svg" width="38" height="38" alt="" /><div>
        <p className="kicker">JOOMYA’S CASINO</p><h1>Roulette</h1>
      </div></div>
      <nav aria-label="Main navigation">
        <button aria-current={view === 'table' ? 'page' : undefined} onClick={() => navigate('table')}>Table</button>
        <button aria-current={view === 'history' ? 'page' : undefined} disabled={spinning} onClick={() => navigate('history')}>History</button>
      </nav>
    </header>
    <main>
      {view === 'table' ? <>
        <section className="panel stage" aria-label="Roulette wheel" ref={stage}>
          <Wheel rotation={rotation} />
          <div className="stage-copy">
            <p className="kicker">EUROPEAN · SINGLE ZERO</p>
            <div aria-live="polite" aria-atomic="true">
              {spinning ? <h2>Wheel spinning…</h2> : result ? <>
                <div className="outcome"><Pocket number={result.number} /><h2>{colorOf(result.number)}</h2></div>
                <p className={`result-net ${result.net > 0 ? 'up' : result.net < 0 ? 'down' : ''}`}>
                  {result.net === 0 ? 'Break even' : `${signed(result.net)} ${chipUnit(result.net)}`}
                </p>
              </> : <>
                <h2>Place your bets</h2>
                <p>Pick a chip, tap the table, then spin.</p>
              </>}
            </div>
          </div>
        </section>

        <section className="panel table" aria-labelledby="table-title">
          <div className="section-head">
            <div><p className="kicker">BETTING TABLE</p><h2 id="table-title">Your bets</h2></div>
            <div className="bank"><small>AVAILABLE</small><strong>{format(available)} <span>{chipUnit(available)}</span></strong></div>
          </div>
          <div className="chip-tray" aria-label="Chip value" role="group">
            {CHIPS.map(value => <button key={value} className={`chip chip-${value}`} aria-label={`${value} ${value === 1 ? 'chip' : 'chips'}`}
              aria-pressed={value === chip} disabled={spinning} onClick={() => setChip(value)}>{value}</button>)}
          </div>
          <BettingTable amounts={amounts} disabled={spinning || available < chip} onBet={addBet} />
          <div className="actions">
            <button className="quiet" disabled={spinning || !bets.length} onClick={() => setBets(current => current.slice(0, -1))}>Undo</button>
            <button className="quiet" disabled={spinning || !bets.length} onClick={() => setBets([])}>Clear</button>
            <span className="wager">{format(stake)} wagered</span>
            <button className="spin" disabled={spinning || !stake} onClick={spin}>{spinning ? 'Spinning…' : 'Spin'}</button>
          </div>
          {game.balance === 0 && <p className="empty">Out of chips? Reset your balance to play again.</p>}
          {available > 0 && available < chip && <p className="empty">Choose a smaller chip to keep betting.</p>}
        </section>
        <div className="table-footer">
          <p>Play money only · No real prizes</p>
          <button className="quiet" disabled={spinning} onClick={resetBalance}>Reset balance</button>
        </div>
        <details className="rules"><summary>Payouts &amp; rules</summary>
          <p>Straight numbers (including 0) pay 35:1. Dozens and columns pay 2:1. Red/black, odd/even and low/high pay 1:1. Winning bets also return the original stake. When 0 lands, all outside bets lose.</p>
        </details>
      </> : <History spins={game.spins} onClear={clearHistory} />}
    </main>
  </>
}

createRoot(document.getElementById('root')).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
}
