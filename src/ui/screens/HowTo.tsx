import { Backglass } from '../components/Backglass';
import { RailButton, Table } from '../components/Controls';

export function HowTo({ onBack }: { onBack: () => void }) {
  return (
    <Table label="How to play" className="screen-howto">
      <Backglass title="How to play" onBack={onBack} compact />

      <section className="panel prose">
        <h2>The idea</h2>
        <p>
          Each turn shows a card with two opposites, like <b>Cold</b> and <b>Hot</b>. A secret target sits somewhere on the
          dial between them. One player, the clue-giver, sees the target and says one clue out loud. Everyone else tries
          to put the needle on the target.
        </p>
        <p>
          Example: the card is Cold to Hot and the target is far to the right. The clue-giver says &ldquo;lava&rdquo;.
        </p>
      </section>

      <section className="panel prose">
        <h2>Points</h2>
        <ul className="zone-key">
          <li>
            <span className="zone-swatch zone-4" aria-hidden="true">4</span> Bullseye: right on the target
          </li>
          <li>
            <span className="zone-swatch zone-3" aria-hidden="true">3</span> Close: just next to it
          </li>
          <li>
            <span className="zone-swatch zone-2" aria-hidden="true">2</span> Near: a little further out
          </li>
          <li>
            <span className="zone-swatch zone-0" aria-hidden="true">0</span> Anywhere else
          </li>
        </ul>
      </section>

      <section className="panel prose">
        <h2>Team Battle</h2>
        <ol>
          <li>Make two teams of at least 2. Teams take turns, and the clue-giver changes each time.</li>
          <li>The clue-giver picks one of two cards, looks at the target, then hides it and passes the phone.</li>
          <li>The clue-giver says the clue. Their team talks and moves the needle together, then taps Lock.</li>
          <li>
            The other team says if the target is <b>left</b> or <b>right</b> of the needle. A correct call scores 1
            point, unless the guessing team hit a bullseye.
          </li>
          <li>A team that scores a bullseye while still behind plays again straight away.</li>
          <li>
            First team to the target score (10 unless you change it) wins. If both teams get there on the same turn, the
            higher score wins. A tie plays on.
          </li>
        </ol>
      </section>

      <section className="panel prose">
        <h2>Free-for-all</h2>
        <ol>
          <li>3 to 12 players sit in a circle. The clue-giver role goes round in seating order.</li>
          <li>The clue-giver picks a card, looks at the target, hides it and says the clue out loud.</li>
          <li>
            The phone goes to each other player in turn. Each one sets the needle in secret and taps Lock. Nobody sees
            the other guesses.
          </li>
          <li>All the needles appear together. Each player scores their own points.</li>
          <li>The clue-giver scores the average of everyone's points, rounded (halves round up).</li>
          <li>
            Once someone reaches the target score (15 unless you change it), the lap finishes so everyone has given the
            same number of clues. Then the highest score wins. A tie at the top plays another lap.
          </li>
        </ol>
      </section>

      <section className="panel prose">
        <h2>Keeping secrets</h2>
        <p>
          When you see a <b>Player up</b> screen, pass the phone to the person named in lights. Only tap the button if it
          is your name. If the app closes, it reopens at the last safe screen, so no secret shows by accident.
        </p>
      </section>

      <RailButton tone="lit" icon="back" onClick={onBack}>
        Back
      </RailButton>
    </Table>
  );
}
