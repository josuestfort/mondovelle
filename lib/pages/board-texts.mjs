// What the pages of the board and card games say: title and description for search engines, and the rules and tips below the table.
// Whoever changes a rule in src/js/lib changes it here too.
export const TEXT = {
  chess: {
    title: 'Chess: play free against the computer or a friend', genre: 'Board game', modes: ['SinglePlayer', 'MultiPlayer'], also: 'chess échecs echek ajedrez checkmate board game',
    desc: 'Free chess in your browser. Five levels from beginner to expert, or two players on one device, with hints and undo. No sign-up, nothing to install.',
    lead: 'Five levels, from a beginner who overlooks things to an expert who thinks ahead. Or play a friend on the same device.',
    how: `<h2>How to play</h2><p>Tap a piece and the squares it can go to light up. Tap one of them, or drag the piece there. Hint suggests a move, Undo takes one back, and Flip shows the board from the other side. Your game is still here when you come back.</p>
<h2>How the pieces move</h2><ul><li><strong>Pawn:</strong> one square forward, or two from its first square. It takes one square diagonally forward. On the last row it becomes a queen, rook, bishop or knight.</li><li><strong>Knight:</strong> two squares one way and one to the side. It is the only piece that jumps over others.</li><li><strong>Bishop:</strong> any distance along a diagonal.</li><li><strong>Rook:</strong> any distance along a row or a column.</li><li><strong>Queen:</strong> like a rook and a bishop together.</li><li><strong>King:</strong> one square in any direction, never to a square that is under attack.</li></ul>
<p>You win by checkmate: the enemy king is under attack and has no way out.</p>
<h2>Two special moves</h2><p><strong>Castling</strong> brings your king to safety. If neither king nor rook has moved and nothing stands between them, tap the king and then the square two steps toward the rook. It is not allowed while the king is in check, or if it would cross a square that is under attack.</p><p><strong>En passant</strong> surprises most beginners. When a pawn goes two squares and lands beside an enemy pawn, that pawn may take it as if it had gone only one, but only on the very next move.</p>
<h2>When nobody wins</h2><p>The game is a draw if the side to move has no legal move but is not in check, if the same position comes up three times, if fifty moves pass without a capture or a pawn move, or if too few pieces are left for a checkmate.</p>
<h2>Three habits that win games</h2><ul><li>Before every move, ask what your opponent’s last move attacks.</li><li>Bring out knights and bishops first, and castle within the first ten moves.</li><li>Count before you trade: a pawn is worth 1, a knight or bishop 3, a rook 5 and a queen 9.</li></ul>`
  },
  checkers: {
    title: 'Checkers: play free online against the computer or a friend', genre: 'Board game', modes: ['SinglePlayer', 'MultiPlayer'], also: 'checkers draughts dames jeu de dames dam damas board game',
    desc: 'Free checkers in your browser with flying kings or American rules. Five levels against the computer, or two players on one device. No sign-up.',
    lead: 'Get a piece across the board and it is crowned, and a crowned piece flies. Against the computer or a friend beside you.',
    how: `<h2>How to play</h2><p>Red moves first. Pieces go one square diagonally forward, always on the dark squares. Tap a piece, then the square; or drag it there.</p>
<h2>Taking</h2><p>If an enemy piece is diagonally in front of you and the square behind it is empty, you jump over it and it leaves the board. If you can jump again from where you land, the same piece goes on in the same turn. <strong>Taking is not a choice:</strong> when you can take, you must. The pieces that may move are the only ones you can pick up.</p>
<h2>Kings</h2><p>A piece that reaches the last row on the other side is crowned at once. From then on it flies: it goes <strong>any distance</strong> along a diagonal, forward or backward, as long as the way is free. It takes in the same way. It can jump over an enemy piece that is farther off, if the square behind that piece is empty, and land on any empty square beyond. If it can take again from one of those squares, it must land there.</p><p>You win when the other side has no pieces left, or none that can move.</p>
<h2>Other rules, if you like them better</h2><p>Press New to choose.</p><ul><li><strong>Standard:</strong> the rules above.</li><li><strong>Backward jumps:</strong> the same, but uncrowned pieces also take backward. A piece that is crowned in the middle of a jump goes on as a king. This is how Russia plays.</li><li><strong>American:</strong> a king goes one square at a time, forward or backward.</li></ul>
<h2>Tips</h2><ul><li>Keep your back row as long as you can. It stops the other side from getting kings.</li><li>Move together. A piece with another one behind it cannot be jumped.</li><li>Since taking is compulsory, you can give away one piece to pull an enemy out of place, and then take two.</li></ul>`
  },
  ludo: {
    title: 'Ludo: play free online with 2 to 4 players', genre: 'Board game', modes: ['SinglePlayer', 'MultiPlayer'], also: 'ludo pachisi parcheesi parchís petits chevaux dice board game',
    desc: 'Free Ludo in your browser for two to four players: the computer, or friends and family on one phone. Short and long games, a fair die, no sign-up.',
    lead: 'Two to four players. Fill the seats with the computer, or pass one phone around the table.',
    how: `<h2>How to play</h2><p>Bring all your pawns from the yard, once around the board and up your own lane to the middle. Whoever gets them all home first wins.</p><ul><li>Tap the die. A pawn leaves the yard only with a <strong>6</strong>.</li><li>If several pawns can move, the ones that can are marked. Tap the one you want.</li><li>A 6 gives you another throw. The third 6 in a row ends your turn.</li><li>Land on a rival and that pawn goes back to its yard. You throw again.</li><li>You need the exact number to get a pawn home. That gives you another throw, too.</li></ul>
<h2>Where you are safe</h2><p>Nobody can be sent home from a square with a star, from the four colored start squares, or from your own lane. Two pawns of one color on a square also protect each other: rivals cannot land there, only pass.</p>
<h2>Short or long</h2><p>With four pawns each, a game against three computers takes ten minutes or more. With two pawns it is over in about four. Press New game to choose, and to decide who sits where: you, the computer, or another person beside you.</p>
<h2>Is the die fair?</h2><p>Yes. Every number has the same chance on every throw, for you and for the computer. In a test of 60,000 throws each number came up between 9,900 and 10,100 times.</p>
<h2>Where Ludo comes from</h2><p>Ludo is a simple form of pachisi, a much older game from India. The French play it as petits chevaux, the Spanish as parchís and Americans as Parcheesi, each with small differences.</p>`
  },
  eights: {
    title: 'Crazy Eights: free online card game for 2 to 4 players', full: 'Crazy Eights', genre: 'Card game', modes: 'SinglePlayer', also: 'crazy eights card game huit américain 8 américain mau mau cards colors',
    desc: 'Play Crazy Eights free against one to three computer players. Match the color or the number, draw two, skip, reverse, and an 8 beats everything.',
    lead: 'Match the color or the number. Some cards make trouble for the next player, and an 8 changes everything.',
    how: `<h2>How to play</h2><p>Everybody gets seven cards. On your turn, play one that matches the top card in <strong>color</strong> or in <strong>number</strong>. The cards you can play stand up a little. If you have none, or want to keep yours, take one from the stack. The first player without cards wins the round.</p>
<h2>Cards with a surprise</h2><ul><li><strong>8:</strong> fits on any card, and you choose the color that comes next.</li><li><strong>2:</strong> the next player takes two cards and misses a turn.</li><li><strong>Queen:</strong> the next player misses a turn.</li><li><strong>Ace:</strong> play turns around and goes the other way. With two players, it is your turn again.</li></ul>
<h2>Points</h2><p>The winner of a round gets the points in the other players’ hands: 50 for an 8, 10 for a jack, queen or king, and the number on the card for all others. The first to reach 200 wins the game.</p>
<h2>Tips</h2><ul><li>Save your 8s for the end, but not too long: an 8 left in your hand gives the winner 50 points.</li><li>Watch the numbers beside the other players. When the next one has only a card or two, it is time for a 2 or a queen.</li><li>If a rival has just taken a card, that color is probably missing in their hand. Stay with it.</li></ul>
<h2>One game, many names</h2><p>The French call it 8 américain, and Germans play a close relative as Mau-Mau. Many families have rules of their own, so do not be surprised if a queen does something else at your grandmother’s table.</p>`
  },
  mahjong: {
    title: 'Mahjong solitaire: free, and every board can be cleared', h1: 'Mahjong solitaire', full: 'Mahjong solitaire', genre: 'Puzzle', modes: 'SinglePlayer', also: 'mahjong mah jong mahjongg solitaire tiles majong madong',
    desc: 'Free mahjong solitaire with nine boards and a new one every day. Every board can be cleared. Hints, undo and shuffle, on phone and computer.',
    lead: 'Take the tiles away two by two until the table is empty. There is a new board every day, and every one can be won.',
    how: `<h2>How to play</h2><p>Tap two tiles with the same picture and they disappear. A tile must be <strong>free</strong>: nothing lies on it, and there is no tile directly to its left or none directly to its right. If a tile is stuck, it shakes.</p><p>The four flowers, on pink, go with each other in any combination. So do the four seasons, on blue. All other tiles need their exact twin.</p>
<h2>If you cannot read Chinese</h2><p>You do not have to. The small number or letter in the corner says which tile it is: 1 to 9, or E, S, W and N for the four winds.</p>
<h2>Every board can be won</h2><p>The tiles are laid backward, two at a time, so there is always a way to clear the table. That does not mean every way works. In our test, a player who took pairs at random got stuck on more than half of the large boards. If that happens to you, take back some moves, or shuffle what is left. After a shuffle the board can be won again.</p>
<h2>Tips</h2><ul><li>Start with the tall stacks and the long rows. They hold the most tiles back.</li><li>Before you take a pair, look for the other two of the same kind. If three are free, choose the two that open up the most.</li><li>Show free tiles, under New game, darkens everything you cannot use. It is a good way to learn.</li></ul>
<h2>Not the same as mahjong</h2><p>The original mahjong is a game for four, a little like rummy, that comes from China. This one borrows only its tiles.</p>`
  },
  solitaire: {
    title: 'Solitaire: free Klondike, and every deal can be won', full: 'Klondike solitaire', genre: 'Card game', modes: 'SinglePlayer', also: 'solitaire klondike patience réussite cards card game',
    desc: 'Free Klondike solitaire on phone and computer. Draw one or three, unlimited undo, hints and a deal of the day. Every deal here can be won.',
    lead: 'The classic Klondike, with one or three cards at a time. We checked every deal: each of them can be won.',
    how: `<h2>How to play</h2><p>Build the four suits up from ace to king on the places at the top. In the seven columns, cards go down in turn: a black 7 on a red 8, a red 6 on the black 7. You can move a whole run at once. An empty column takes only a king.</p><p>Tap a card and it goes to the best place by itself, or drag it where you want it. Tap the stack for new cards. When it is empty, tap it again and it starts over, as often as you like.</p>
<h2>Every deal can be won</h2><p>Not every shuffled deck can be. We let a program play 4,096 deals to the end, drawing three cards at a time, and kept the 2,771 for which it found a way to win. Only those are dealt here, and they work with one card at a time as well. If you get stuck, there was another way: Undo goes back as far as you like.</p>
<h2>Deal of the day</h2><p>Everybody gets the same cards on the same day. Each deal has a number, so you can also send a friend yours and see who is faster.</p>
<h2>Tips</h2><ul><li>First turn over the hidden cards, and begin with the longest columns.</li><li>Do not empty a column unless you have a king to put there.</li><li>Do not rush cards to the top. A red 5 up there cannot hold a black 4 any more.</li><li>With three cards at a time, playing one card changes which ones come up in the next round.</li></ul>`
  }
};
