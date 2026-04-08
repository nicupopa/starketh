# Starketh

A real-time, Star Wars-themed web strategy game built around the board game **Khet** (Laser Chess). Two players face off on a reflective battlefield, positioning mirrored pieces to redirect their laser and eliminate the opponent's Pharaoh.

---

## Team

**Team Starketh**

| Member | |
|---|---|
| Benjamin Fortier | |
| Nicolae Popa | |

---

## Setup

The entire application runs as a single Docker stack. There is no local installation required.

### Access URLs

The application is deployed on the school server and is accessible at:

**http://startketh.ps8.pns.academy:80**

If you are running it locally instead, the application will be available at:

**http://localhost:8000**

> **Note:** The frontend code is configured to point to the school server URL by default. If you are running locally, you will need to update the two server URL references in the frontend to `http://localhost:8000` before building.

### Running Locally

**Prerequisites:** Docker and Docker Compose must be installed on your machine.

**1. Clone the repository**

```bash
git clone <repository-url>
cd ps8-26-starketh-main
```

**2. Create your environment file**

Create a `.env` file at the root of the project with a secret key for authentication:

```
JWT_SECRET=your_secret_key_here
```

**3. Start the application**

```bash
docker-compose up --build
```

**4. Stop the application**

```bash
docker-compose down
```

---

## Features

### Accounts & Security

**Registration** requires a username, a password, and a security question with an answer. Security questions are chosen from a list: your first pet's name, the city you were born in, your first school, or your childhood hero.

**Login** issues a session that lasts for 7 days via a secure cookie, so you stay logged in across browser sessions without re-entering your password. Your access token refreshes automatically every 50 minutes while you are active.

**Password Recovery** is done entirely without email. On the login screen, click "Forgot Password" and enter your username. You will be shown your chosen security question. Answer it correctly, choose a new password, and you regain access to your account.

---

### Matchmaking

**Local Game:** Start a split-screen match against a second player. No account required.

**Online Matchmaking:** Click "Play Online" and you will be placed in a queue. The first available opponent is matched with you automatically. Both players are placed into a private game room and the match begins.

**Private Challenge:** From your Friends List, click "Challenge" next to an online friend. Your friend receives an instant pop-up notification and can accept or decline. If they accept, both players are dropped directly into a private match. Challenges can also be cancelled at any time before the opponent responds.

---

### Chat

**Global Chat** is a channel visible to everyone on the platform. It loads the last 300 messages when you open it. Every player's displayed name in chat shows their currently equipped Title badge.

**Private Chat** lets you open a one-on-one conversation with any friend. Click "Chat" on a friend's card in the Friends List to open their conversation window. The last 300 messages of your conversation are loaded immediately. If your friend is not online when you send a message, they will receive a notification the next time they log in.

---

### In-Game Emote Relay

During an online match, a tray of 5 emote buttons appears in the game HUD. Each emote is sent in real time to your opponent and appears as a floating hologram animation over their timer.

| Emote | Meaning |
|---|---|
| 🤝 GG / Respect | Good game |
| 🥱 Taunt / Waiting | Your opponent is taking too long |
| 💦 Panic / Mistake | You made a mistake |
| 💢 Rage | Frustration |
| 🌀 Mind Trick | Bamboozled |

A 3-second global cooldown applies after each emote — you cannot spam your opponent. The tray is hidden in local games and menus, appearing only during active online matches.

---

### Holographic Piece Tooltip

Hovering over any piece on the board displays a dynamic HUD tooltip that identifies the piece by name and shows its ownership context. It shows "YOUR PHARAOH" if it belongs to you, "ENEMY PHARAOH" if it belongs to your opponent.

---

### Friends List & Presence

Your Friends List shows all your friends alongside their real-time online or offline status. When a friend comes online or goes offline, their card updates live.

To add a friend, open the Friends panel and use the search bar to find them by username. A friend request is sent with one click. Incoming requests appear in the panel and can be accepted or rejected.

Each friend card can be expanded to reveal three actions: open a private chat, send a challenge, or remove the friend. The challenge button is automatically disabled for offline friends.

---

### Notifications

A notification dot appears on your profile avatar when you have unread messages or events. A separate dot appears on the Friends button when a friend has sent you a private message while you were away. Both dots clear automatically when you read the relevant item.

During a game, move errors (such as trying to move a piece that is out of bounds or already moved this turn) are displayed as a temporary error banner above the board.

---

### Statistics

Your personal statistics panel shows a full record of your performance:

- Total Matches Played
- Wins
- Losses
- Win Rate (%)
- Current Win Streak
- Highest Win Streak

Statistics are updated live at the end of every match and are accessible from your profile menu at any time.

---

### ELO Ranking & Tiers

Every online match affects your ELO rating using the standard Elo formula with a K-factor of 32. Winning against a stronger opponent gains more ELO and losing to a weaker one loses more. Draws result in no ELO change.

If your opponent abandons a match, you are awarded 50% of the ELO you would have received for a full win. The abandoning player receives the full loss penalty.

Your ELO places you in one of three tiers, displayed on your profile and on the Leaderboard:

| Tier | ELO Required |
|---|---|
| 🥉 Bronze | Starting tier (below 1,200) |
| 🥈 Silver | 1,200 ELO or above |
| 🥇 Gold | 1,500 ELO or above |

---

### Leaderboard

The Global Leaderboard ranks all players by ELO, from highest to lowest. It shows each player's username, tier, ELO score, and their currently equipped Title. Your own row is highlighted. The leaderboard is publicly visible.

---

### Achievements

There are 20 achievements divided across four progression tiers. Unlocking certain achievements rewards you with an equippable Title that is displayed next to your name in chat and on the leaderboard.

#### Padawan

| Achievement | How to Unlock |
|---|---|
| **Awakening** | Create an account and log in for the first time. |
| **Cantina Patron** | Play your very first match. |
| **Rebel Alliance** | Add your first friend to your Friends List. |
| **Holo-Net Broadcaster** | Send your first message in the Global Chat. |
| **First Strike** | Win your first match. |

#### Jedi Knight

| Achievement | How to Unlock |
|---|---|
| **Combat Training** | Play 10 matches total. |
| **The Force is Strong** | Reach the Silver Tier (1,200+ ELO). |
| **Punch It, Chewie!** | Win a match in under 60 seconds. |
| **Duel of the Fates** | Play a private match against a friend. |
| **Smuggler's Run** | Play at least one game per day for 3 consecutive days. |

#### Jedi Master

| Achievement | How to Unlock |
|---|---|
| **Never Tell Me the Odds** | Win 3 games in a row. |
| **Clone Wars Veteran** | Play 50 matches total. |
| **High Ground** | Reach the Gold Tier (1,500+ ELO). |
| **Trench Run** | Win a grueling match that lasts longer than 2 minutes. |
| **Jedi Council Member** | Play at least one game per day for 7 consecutive days. |

#### Galactic Legend

| Achievement | How to Unlock |
|---|---|
| **The Chosen One** | Win 10 games in a row. |
| **Sith Slayer** | Defeat a Gold-tier player while you are still Silver or Bronze. |
| **Force Ghost** | Play 100 matches total. |
| **One With the Force** | Win with a flawless, perfect strategy. |
| **Execute Order 66** | Find the hidden Easter egg. |

**Note:** Only the first 10 achievements are currently accessible. The rest are WIP.

---

### Titles

Five exclusive Titles can be earned and equipped. A Title appears as a badge next to your username everywhere your name is shown — in chat, on the leaderboard, and on friend cards.

| Title | Unlocked By |
|---|---|
| Force Sensitive | Awakening |
| The Cantina Patron | Cantina Patron |
| First Striker | First Strike |
| Rebel Scum | Rebel Alliance |
| Galactic Voice | Holo-Net Broadcaster |

Titles are equipped from the Achievements panel. Only one Title can be active at a time.
