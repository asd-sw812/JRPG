using System;

namespace SchoolRpg
{
    public enum Period { Morning, School, Erosion, Night, Finished }
    public enum Encounter { None, Scout, Elite, FloorBoss }
    public enum SchoolAction { Study, Train, Work, Social, Rest }
    public enum Place { Nothing, Scout, Elite, FloorBoss, Core, Stairs, Ice }

    [Serializable]
    public sealed class Campaign
    {
        public const int Dawn = 8 * 60, ErosionStart = 16 * 60, ErosionEnd = 20 * 60;
        public const int Days = 365, MaxAp = 4, Width = 11, Height = 7;
        public int Day = 1, Minute = Dawn, AP = MaxAp, X = 1, Y = 3;
        public int Money, Study, Strength, Xp, Level = 1, StatPoints, Essence;
        public int[] Bonds = new int[3], Links = new int[3], ReserveXp = new int[3];
        public bool[] Contracts = new bool[3], Party = new bool[3], Jobs = new bool[3];
        public bool ScoutDefeated, EliteDefeated, BossDefeated, CoreBroken, SwitchOn, IceOpen, Cleared;
        public bool Inside, ClassTaken;
        public Period Period = Period.Morning;
        public Encounter Pending;
        public string Message = "Attend class, spend AP, then enter the school at 16:00.";
        public DateTime Date { get { return new DateTime(2026, 3, 2).AddDays(Day - 1); } }
        public bool Weekend { get { return Date.DayOfWeek == DayOfWeek.Saturday || Date.DayOfWeek == DayOfWeek.Sunday; } }
        public static readonly string[] Names = { "Ember", "Iris", "Rowan" };
        public static readonly string[] Deities = { "Flame", "Insight", "Shelter" };

        public bool Attend()
        {
            if (Period != Period.Morning) return false;
            ClassTaken = !Weekend;
            if (ClassTaken) Study++;
            Period = Period.School; Minute = 12 * 60;
            Message = ClassTaken ? "Class finished. No AP spent." : "Weekend: no classes today.";
            return true;
        }

        public bool Spend(SchoolAction action, int companion = 0)
        {
            if (Period != Period.School && Period != Period.Night) return false;
            if (action == SchoolAction.Social && !Index(companion)) return false;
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
                    Bonds[companion]++;
                    if (Bonds[companion] == 2) Party[companion] = true;
                    break;
                case SchoolAction.Rest: if (Contracts[2]) Links[2]++; break;
            }
            Message = action + ": -" + cost + " AP.";
            return true;
        }

        public bool StartErosion()
        {
            if (Period != Period.School) return false;
            Minute = ErosionStart; Period = Period.Erosion; Inside = true; X = 1; Y = 3;
            Message = "Explore the floor. Actions, not real time, spend dungeon minutes.";
            return true;
        }

        public static bool Wall(int x, int y)
        {
            return x <= 0 || x >= Width - 1 || y <= 0 || y >= Height - 1
                || (x == 5 && y != 1 && y != 3) || (x == 8 && (y == 4 || y == 5));
        }

        public Place ObjectAt(int x, int y)
        {
            if (x == 5 && y == 3 && !IceOpen) return Place.Ice;
            if (x == 3 && y == 3 && !ScoutDefeated) return Place.Scout;
            if (x == 7 && y == 1 && !EliteDefeated) return Place.Elite;
            if (x == 8 && y == 3)
                return !BossDefeated ? Place.FloorBoss : (!CoreBroken ? Place.Core : Place.Nothing);
            if (x == 9 && y == 3) return Place.Stairs;
            return Place.Nothing;
        }

        public bool Move(int dx, int dy)
        {
            if (!Inside || Pending != Encounter.None || Math.Abs(dx) + Math.Abs(dy) != 1) return false;
            int x = X + dx, y = Y + dy;
            if (Wall(x, y) || ObjectAt(x, y) == Place.Ice) return false;
            var target = ObjectAt(x, y);
            if (target == Place.FloorBoss && !SwitchOn) { Message = "Door locked. Use the breaker at the north-west corner."; return false; }
            if (target == Place.Stairs && !CoreBroken) { Message = "Destroy the core to unlock the stairs."; return false; }
            if (!SpendMinutes(4)) return false;
            X = x; Y = y;
            if (target == Place.Scout) Pending = Encounter.Scout;
            if (target == Place.Elite) Pending = Encounter.Elite;
            if (target == Place.FloorBoss) Pending = Encounter.FloorBoss;
            return true;
        }

        public bool Interact()
        {
            if (!Inside || Pending != Encounter.None) return false;
            if (Near(2, 1) && !SwitchOn)
            {
                if (!SpendMinutes(12)) return false;
                SwitchOn = true; Message = "Breaker on. The boss door is open."; return true;
            }
            if (Near(5, 3) && !IceOpen)
            {
                if (!Party[0])
                {
                    Message = "Bring Ember to melt the ice, or take the north corridor.";
                    return false;
                }
                if (!SpendMinutes(4)) return false;
                IceOpen = true; Money += 15; Message = "Shortcut open. Found 15 credits."; return true;
            }
            if (Near(8, 3) && BossDefeated && !CoreBroken)
            {
                if (!SpendMinutes(8)) return false;
                CoreBroken = true; Message = "Core destroyed. Stairs unlocked."; return true;
            }
            if (Near(9, 3) && CoreBroken)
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
            int xp = kind == Encounter.Scout ? 20 : kind == Encounter.Elite ? 35 : 60;
            GainXp(xp); Money += xp / 2;
            for (int i = 0; i < 3; i++) if (Bonds[i] >= 2) ReserveXp[i] += Party[i] ? xp : xp / 2;
            if (kind == Encounter.Scout) ScoutDefeated = true;
            if (kind == Encounter.Elite) { EliteDefeated = true; Essence += 6; }
            if (kind == Encounter.FloorBoss) BossDefeated = true;
            Message = "Victory: +" + xp + " XP." + (kind == Encounter.Elite ? " +6 essence." : "");
            // Resolve rewards first so a victory on the deadline still persists.
            SpendMinutes(kind == Encounter.Scout ? 16 : kind == Encounter.Elite ? 24 : 32);
        }

        public bool NextDay()
        {
            if (Period != Period.Night) return false;
            if (Day >= Days) { Period = Period.Finished; Message = "The year is over."; return true; }
            Day++; Minute = Dawn; AP = MaxAp; Period = Period.Morning;
            ScoutDefeated = false; ClassTaken = false;
            for (int i = 0; i < 3; i++) if (Jobs[i])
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
            if (!Index(i) || Bonds[i] < 2 || Jobs[i] || Inside) return false;
            Party[i] = !Party[i]; return true;
        }

        public bool Dispatch(int i)
        {
            if (!Index(i) || Bonds[i] < 2 || Party[i] || Jobs[i] || Inside || Period == Period.Finished) return false;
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
            Inside = false; Pending = Encounter.None; X = 1; Y = 3; Minute = ErosionEnd;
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
        private static bool Index(int i) { return i >= 0 && i < 3; }
    }
}
