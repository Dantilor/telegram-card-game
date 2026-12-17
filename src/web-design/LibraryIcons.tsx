/** A pair of small enamel illustrations, drawn on the same grid. */
export function LibraryIcon({ book }: { book: boolean }) {
  return (
    <svg
      className={"libraryIcon " + (book ? "volume" : "pad")}
      aria-hidden="true"
      viewBox="0 0 64 54"
      stroke="#29194b"
      strokeWidth="2.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {book ? (
        <g transform="rotate(7 32 27)">
          <path
            fill="#ed5045"
            d="M4 10Q19 7 32 15Q45 7 60 10V45L35 50Q32 52 29 50L4 45Z"
          />
          <path
            fill="#fff1ce"
            d="M7 8Q20 5 32 14Q46 5 57 8V40Q44 38 32 46Q21 39 7 40Z"
          />
          <path
            fill="#fffdf3"
            d="M10 4Q22 3 32 11Q43 3 54 4V36Q43 36 32 43Q21 36 10 36Z"
          />
          <path fill="#ffb331" stroke="none" d="M13 8L29 13V34L13 31Z" />
          <path
            fill="#f35b40"
            strokeWidth="1.7"
            d="M23 10L15 21L20 21L17 31L28 18L22 18Z"
          />
          <path d="M32 11V42" />
          <path fill="#91d8ff" strokeWidth="1.8" d="M36 13L50 9V21L36 24Z" />
          <path d="M37 29L49 26M37 34L46 31" strokeWidth="2" />
          <path d="M44 5V15L47 12L50 13V4Z" fill="#ed5045" strokeWidth="1.6" />
        </g>
      ) : (
        <g transform="rotate(-8 32 27)">
          <path
            fill="#aa95ec"
            d="M6 22Q9 6 22 8L32 10L42 8Q55 6 58 22L62 40Q61 52 51 49L40 39H24L13 49Q2 52 2 40Z"
          />
          <path
            fill="#fdfbff"
            d="M6 19Q9 5 22 6L32 9L42 6Q55 5 58 19L61 37Q61 48 52 44L41 34H23L12 44Q3 48 3 37Z"
          />
          <path
            fill="#e0e2ff"
            stroke="none"
            d="M6 39L14 34Q18 32 25 32H41L54 40L51 34Q56 35 58 40Q57 44 53 43L41 33H23L11 43Q7 44 6 39Z"
          />
          <path
            fill="#42316c"
            strokeWidth="1.6"
            d="M15 14H20V19H25V24H20V29H15V24H10V19H15Z"
          />
          <g strokeWidth="1.6">
            <circle cx="46" cy="15" r="3.1" fill="#ffb936" />
            <circle cx="52" cy="21" r="3.1" fill="#f95c58" />
            <circle cx="40" cy="21" r="3.1" fill="#52bafa" />
            <circle cx="46" cy="27" r="3.1" fill="#42d4ac" />
          </g>
          <path d="M29 15H35" stroke="#8e72cd" strokeWidth="3" />
          <circle cx="32" cy="26" r="3.4" fill="#6c54ab" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
}
