export function BattleMark() {
  return (
    <div className="battle-mark" aria-label="Stickman Battle">
      <svg viewBox="0 0 72 72" aria-hidden="true" fill="currentColor">
        <path d="M9 44A29 29 0 1 1 61 50L57 45A24 24 0 1 0 11 39L6 31Z" />
        <path d="M1 68L44 10 33 32 67 3 26 59 37 37Z" />
        <path fill="#fff2d9" d="M9 8 26 21 32 28 27 35 22 28ZM37 44 43 37 51 46 58 40 61 44 56 50 68 62 63 67 51 54 44 59 41 56 46 50Z"/>
      </svg>
      <span>STICKMAN <b>BATTLE</b></span>
    </div>
  );
}
