using System;

namespace SchoolRpg
{
    public enum Period { Morning, School, Erosion, Night, Finished }
    public enum Encounter { None, Scout, Elite, FloorBoss, Patrol }
    public enum SchoolAction { Study, Train, Work, Social, Rest }
    public enum Place { Nothing, Scout, Elite, FloorBoss, Core, Stairs, Ice, Patrol, Breaker, Relay, Gate, Cache }

    [Serializable]
    public sealed class Campaign
    {
        public const int Dawn = 8 * 60, ErosionStart = 16 * 60, ErosionEnd = 20 * 60;
        public const int Days = 365, MaxAp = 4, Width = 21, Height = 13;
        public const int CompanionCount = 9, MaxActive = 3, RecruitBond = 2;
        public int Day = 1, Minute = Dawn, AP = MaxAp, X = 1, Y = 3;
        public int Money, Study, Strength, Xp, Level = 1, StatPoints, Essence;
        public int[] Bonds = new int[CompanionCount], Links = new int[3], ReserveXp = new int[CompanionCount];
        public bool[] Contracts = new bool[3], Party = new bool[CompanionCount], Jobs = new bool[CompanionCount];
        public int[] LastSocialDay = new int[CompanionCount];
        public bool ScoutDefeated, EliteDefeated, BossDefeated, CoreBroken, SwitchOn, IceOpen, Cleared;
        public bool Inside, ClassTaken;
        public bool RelayOn, PatrolDefeated, CacheOpened;
        public Period Period = Period.Morning;
        public Encounter Pending;
        public string Message = "Attend class, spend AP, then enter the school at 16:00.";
        public DateTime Date { get { return new DateTime(2026, 3, 2).AddDays(Day - 1); } }
        public bool Weekend { get { return Date.DayOfWeek == DayOfWeek.Saturday || Date.DayOfWeek == DayOfWeek.Sunday; } }
        public static readonly string[] Names = { "Ember", "Iris", "Rowan", "Mina", "Jun", "Sora", "Hana", "Yuri", "Jin" };
        // Prototype room assignments. Coordinates are stable even when a student is absent.
        public static readonly string[] Hangouts = { "Library", "Gym", "Music room", "Science room",
            "Art room", "Student council", "Infirmary", "Classroom", "Roof access" };
        private static readonly int[] HangoutX = { 3, 3, 5, 10, 10, 15, 16, 2, 19 };
        private static readonly int[] HangoutY = { 2, 10, 4, 7, 2, 4, 9, 8, 10 };
        private static readonly string[] Greetings = {
            "I'm putting the library books back in order.",
            "Just finished my training. Want to take a break?",
            "I was practicing in the music room.",
            "I'm checking the club equipment before we use it.",
            "Still working on a sketch for art class.",
            "The student council paperwork never seems to end.",
            "I'm making sure the first aid supplies are stocked.",
            "I'm reviewing today's class notes.",
            "It's quieter up here near the roof stairs."
        };
        [NonSerialized] public int TalkingTo = -1;
        public bool AtSchool { get { return Period == Period.School && !Inside; } }
        public bool CanWalk { get { return Inside; } }
        public static int RoomX(int i) { return HangoutX[i]; }
        public static int RoomY(int i) { return HangoutY[i]; }
        public int CurrentSchoolRoom
        {
            get
            {
                if (!AtSchool) return -1;
                for (int i = 0; i < CompanionCount; i++)
                    if (X == RoomX(i) && Y == RoomY(i)) return i;
                return -1;
            }
        }
        public string SchoolLocation { get { return CurrentSchoolRoom < 0 ? "School entrance" : Hangouts[CurrentSchoolRoom]; } }
        public bool TravelSchool(int room)
        {
            if (!AtSchool || room < -1 || room >= CompanionCount) return false;
            X = room < 0 ? 1 : RoomX(room);
            Y = room < 0 ? 3 : RoomY(room);
            TalkingTo = -1;
            Message = "Arrived at " + SchoolLocation + ". Travel costs no AP." +
                (room < 0 ? "" : AvailableToday(room) ? " " + Names[room] + " is here. Greet with E."
                    : " " + Names[room] + " is away. " + Availability(room));
            return true;
        }
        public bool NearCompanion(int i)
        {
            return CompanionIndex(i) && AtSchool && AvailableToday(i) && CurrentSchoolRoom == i;
        }
        public int NearbyCompanion
        {
            get { int room = CurrentSchoolRoom; return room >= 0 && NearCompanion(room) ? room : -1; }
        }
        public bool Greet(int i)
        {
            if (!NearCompanion(i)) return false;
            TalkingTo = i;
            Message = Names[i] + ": " + Greetings[i] +
                (LastSocialDay[i] == Day ? " See you next time." : " Spend time together?");
            return true;
        }
        public bool EndConversation()
        {
            TalkingTo = -1;
            Message = "Choose a destination on the school map or gather at 16:00.";
            return true;
        }
        public static readonly string[] Roles = { "Fire / Scout", "Frost / Guard", "Spark / Striker", "Spark / Runner",
            "Physical / Guard", "Frost / Striker", "Fire / Runner", "Physical / Scout", "Spark / Guard" };
        // Monday through Sunday; each calendar day has a different set.
        private static readonly int[][] Schedule = {
            new[] { 0, 2, 4 }, new[] { 1, 3, 5 }, new[] { 0, 4, 6 }, new[] { 2, 3, 7 },
            new[] { 1, 5, 8 }, new[] { 0, 6, 7 }, new[] { 2, 4, 8 }
        };
        public bool AvailableToday(int i)
        {
            return CompanionIndex(i) && Array.IndexOf(Schedule[((int)Date.DayOfWeek + 6) % 7], i) >= 0;
        }
        public bool CanSocialize(int i)
        {
            return NearCompanion(i) && TalkingTo == i && Day != LastSocialDay[i] && AP > 0;
        }
        public string Availability(int i)
        {
            if (!CompanionIndex(i)) return "Unavailable";
            if (AvailableToday(i)) return LastSocialDay[i] == Day ? "Met today" : "Here today";
            for (int d = 1; d < 7; d++)
            {
                var next = Date.AddDays(d).DayOfWeek;
                if (Array.IndexOf(Schedule[((int)next + 6) % 7], i) >= 0) return "Next: " + next;
            }
            return "Unavailable";
        }
        public int ActiveCount { get { return Array.FindAll(Party, selected => selected).Length; } }
        public void UpgradeSave()
        {
            Array.Resize(ref Bonds, CompanionCount);
            Array.Resize(ref ReserveXp, CompanionCount);
            Array.Resize(ref Party, CompanionCount);
            Array.Resize(ref Jobs, CompanionCount);
            Array.Resize(ref LastSocialDay, CompanionCount);
            if (BossDefeated) RelayOn = true;
            TalkingTo = -1;
            if (!Inside && (Wall(X, Y) || AtSchool && CurrentSchoolRoom < 0)) { X = 1; Y = 3; }
        }
        public static readonly string[] Deities = { "Flame", "Insight", "Shelter" };

        public bool Attend()
        {
            if (Period != Period.Morning) return false;
            ClassTaken = !Weekend;
            if (ClassTaken) Study++;
            Period = Period.School; Minute = 12 * 60; X = 1; Y = 3; TalkingTo = -1;
            Message = ClassTaken ? "Class finished. Select a destination on the school map and greet a classmate." : "Weekend: no classes today. Visit a classmate." ;
            return true;
        }

        public bool Spend(SchoolAction action, int companion = 0)
        {
            if (Period != Period.School && Period != Period.Night) return false;
            if (action == SchoolAction.Social && !CanSocialize(companion)) return false;
            if (action == SchoolAction.Work && !Weekend) return false;
            int cost = action == SchoolAction.Work || action == SchoolAction.Train ? 2 : 1;
            if (AP < cost) return false;
            AP -= cost;
            switch (action)
            {
                case SchoolAction.Study: Study += 2; if (Contracts[1]) Links[1]++; break;
                case SchoolAction.Train: Strength++; if (Contracts[0]) Links[0]++; break;
                case SchoolAction.Work: Money += 30; break;
                case SchoolAction.Social:
                    LastSocialDay[companion] = Day;
                    Bonds[companion]++;
                    if (Bonds[companion] == RecruitBond && ActiveCount < MaxActive) Party[companion] = true;
                    break;
                case SchoolAction.Rest: if (Contracts[2]) Links[2]++; break;
            }
            Message = action == SchoolAction.Social
                ? Names[companion] + " bond +1 (-1 AP)" + (Bonds[companion] == RecruitBond ? " / Recruited!" : "")
                : action + ": -" + cost + " AP.";
            return true;
        }

        public bool StartErosion()
        {
            if (Period != Period.School) return false;
            Minute = ErosionStart; Period = Period.Erosion; Inside = true; X = 1; Y = 3; TalkingTo = -1;
            Message = "Explore the floor. Actions, not real time, spend dungeon minutes.";
            return true;
        }

        public static bool Wall(int x, int y)
        {
            return x <= 0 || x >= Width - 1 || y <= 0 || y >= Height - 1
                || (x == 7 && y != 3 && y != 10)
                || (x == 13 && y != 5)
                || (y == 7 && x >= 14 && x < 18)
                || (y == 6 && x >= 2 && x <= 5 && x != 3)
                || (y == 8 && x >= 9 && x <= 12 && x != 11);
        }

        public string Zone
        {
            get { return X < 7 ? "West classrooms" : X < 13 ? "Science wing & archive" : "Deep east wing"; }
        }

        public Place ObjectAt(int x, int y)
        {
            if (x == 3 && y == 9) return Place.Breaker;
            if (x == 7 && y == 3 && !IceOpen) return Place.Ice;
            if (x == 4 && y == 3 && !ScoutDefeated) return Place.Scout;
            if (x == 10 && y == 5 && !PatrolDefeated) return Place.Patrol;
            if (x == 11 && y == 7) return Place.Relay;
            if (x == 11 && y == 10 && !EliteDefeated) return Place.Elite;
            if (x == 13 && y == 5) return Place.Gate;
            if (x == 16 && y == 3 && !CacheOpened) return Place.Cache;
            if (x == 18 && y == 8)
                return !BossDefeated ? Place.FloorBoss : (!CoreBroken ? Place.Core : Place.Nothing);
            if (x == 19 && y == 8) return Place.Stairs;
            return Place.Nothing;
        }

        public bool Move(int dx, int dy)
        {
            if (!CanWalk || Pending != Encounter.None || Math.Abs(dx) + Math.Abs(dy) != 1) return false;
            int x = X + dx, y = Y + dy;
            if (Wall(x, y)) return false;
            if (ObjectAt(x, y) == Place.Ice) return false;
            var target = ObjectAt(x, y);
            if (target == Place.Elite && !SwitchOn) { Message = "Archive locked. Restore the west breaker first."; return false; }
            if ((target == Place.Gate || target == Place.FloorBoss) && !RelayOn)
            { Message = "East wing sealed. Activate the science relay first." ; return false; }
            if (target == Place.Stairs && !CoreBroken) { Message = "Destroy the core to unlock the stairs."; return false; }
            if (!SpendMinutes(3)) return false;
            X = x; Y = y;
            if (target == Place.Scout) Pending = Encounter.Scout;
            if (target == Place.Patrol) Pending = Encounter.Patrol;
            if (target == Place.Elite) Pending = Encounter.Elite;
            if (target == Place.FloorBoss) Pending = Encounter.FloorBoss;
            return true;
        }

        public bool Interact()
        {
            if (AtSchool)
            {
                int i = NearbyCompanion;
                if (i >= 0) return Greet(i);
                Message = "Nobody to greet at this destination. Check the map.";
                return false;
            }
            if (!Inside || Pending != Encounter.None) return false;
            if (Near(3, 9) && !SwitchOn)
            {
                if (!SpendMinutes(10)) return false;
                SwitchOn = true; Message = "West breaker on. Archive and science relay powered."; return true;
            }
            if (Near(7, 3) && !IceOpen)
            {
                if (!Party[0])
                {
                    Message = "Bring Ember to melt the ice, or use the far corridor.";
                    return false;
                }
                if (!SpendMinutes(4)) return false;
                IceOpen = true; Money += 15; Message = "Shortcut open. Emergency conduit powers the relay. Found 15 credits." ; return true;
            }
            if (Near(11, 7) && !RelayOn)
            {
                if (!SwitchOn && !IceOpen) { Message = "Restore west power or melt the emergency conduit ice."; return false; }
                if (!SpendMinutes(10)) return false;
                RelayOn = true; Message = "Science relay on. Deep east wing unlocked."; return true;
            }
            if (Near(16, 3) && !CacheOpened)
            {
                if (!SpendMinutes(6)) return false;
                CacheOpened = true; Money += 20; Message = "Supply cache: +20 credits."; return true;
            }
            if (Near(18, 8) && BossDefeated && !CoreBroken)
            {
                if (!SpendMinutes(8)) return false;
                CoreBroken = true; Message = "Core destroyed. Stairs unlocked."; return true;
            }
            if (Near(19, 8) && CoreBroken)
            {
                Cleared = true; Leave("Floor 1 clear. Floor 2 is out of this prototype."); return true;
            }
            Message = "Nothing to interact with here."; return false;
        }

        public void Resolve(bool victory)
        {
            var kind = Pending;
            if (kind == Encounter.None) return;
            Pending = Encounter.None;
            if (!victory) { Leave("Party fell. Returned to the school; permanent progress kept."); return; }
            int xp = kind == Encounter.Scout ? 20 : kind == Encounter.Patrol ? 25 : kind == Encounter.Elite ? 35 : 60;
            GainXp(xp); Money += xp / 2;
            for (int i = 0; i < CompanionCount; i++) if (Bonds[i] >= RecruitBond) ReserveXp[i] += Party[i] ? xp : xp / 2;
            if (kind == Encounter.Scout) ScoutDefeated = true;
            if (kind == Encounter.Patrol) PatrolDefeated = true;
            if (kind == Encounter.Elite) { EliteDefeated = true; Essence += 6; }
            if (kind == Encounter.FloorBoss) BossDefeated = true;
            Message = "Victory: +" + xp + " XP." + (kind == Encounter.Elite ? " +6 essence." : "");
            // Resolve rewards first so a victory on the deadline still persists.
            SpendMinutes(kind == Encounter.Scout || kind == Encounter.Patrol ? 16 : kind == Encounter.Elite ? 24 : 32);
        }

        public bool NextDay()
        {
            if (Period != Period.Night) return false;
            if (Day >= Days) { Period = Period.Finished; Message = "The year is over."; return true; }
            Day++; Minute = Dawn; AP = MaxAp; Period = Period.Morning; TalkingTo = -1; X = 1; Y = 3;
            ScoutDefeated = false; PatrolDefeated = false; ClassTaken = false;
            for (int i = 0; i < CompanionCount; i++) if (Jobs[i])
            {
                Jobs[i] = false; ReserveXp[i] += 15; Money += 10;
            }
            Message = "New day. AP restored; cleared shortcuts, elite and boss progress persist.";
            return true;
        }

        public bool MakeContract(int i)
        {
            if (!Index(i) || Pending != Encounter.None || Contracts[i]) return false;
            Contracts[i] = true; return true;
        }

        public bool Invest(int i)
        {
            if (!Index(i) || !Contracts[i] || Essence <= 0 || Pending != Encounter.None) return false;
            Essence--; Links[i]++; Message = Deities[i] + " link " + Links[i] + " / next threshold " + (Links[i] < 5 ? "5" : "reached");
            return true;
        }

        public bool ToggleParty(int i)
        {
            if (!CompanionIndex(i) || Bonds[i] < RecruitBond || Jobs[i] || Inside || (!Party[i] && ActiveCount >= MaxActive)) return false;
            Party[i] = !Party[i]; return true;
        }

        public bool Dispatch(int i)
        {
            if (!CompanionIndex(i) || Bonds[i] < RecruitBond || Party[i] || Jobs[i] || Inside || Period == Period.Finished) return false;
            Jobs[i] = true; return true;
        }

        public bool Upgrade()
        {
            if (StatPoints <= 0 || Pending != Encounter.None) return false;
            StatPoints--; Strength++; return true;
        }

        public void Leave(string reason = "Returned to the real school.")
        {
            if (Period != Period.Erosion) return;
            Inside = false; Pending = Encounter.None; X = 1; Y = 3; TalkingTo = -1; Minute = ErosionEnd;
            Period = Period.Night; Message = reason;
        }

        private bool SpendMinutes(int amount)
        {
            Minute += amount;
            if (Minute < ErosionEnd) return true;
            Leave("20:00: forced return. Permanent progress kept."); return false;
        }

        private void GainXp(int amount)
        {
            Xp += amount;
            while (Xp >= Level * 30) { Xp -= Level * 30; Level++; StatPoints += 2; }
        }

        private bool Near(int x, int y) { return Math.Abs(X - x) + Math.Abs(Y - y) <= 1; }
        private static bool CompanionIndex(int i) { return i >= 0 && i < CompanionCount; }
        private static bool Index(int i) { return i >= 0 && i < 3; }
    }
}
