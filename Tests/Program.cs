using System;
using System.Linq;
using SchoolRpg;

static class Tests
{
    static int checks;
    static void Check(bool test, string name)
    {
        if (!test) throw new Exception(name);
        checks++;
    }

    static void Main()
    {
        var g = new Campaign();
        Check(g.Attend() && g.AP == 4 && g.ClassTaken, "free weekday classes");
        Check(!g.Spend(SchoolAction.Work), "weekday job not offered");
        Check(Campaign.Names.Length == 9, "nine companions plus leader");
        Check(g.AvailableToday(0) && !g.AvailableToday(1), "Monday roster");
        Check(!g.Spend(SchoolAction.Social, 1) && g.AP == 4, "absent companion spends no AP");
        Check(!g.Spend(SchoolAction.Social, 0) && !g.Greet(0) && g.AP == 4, "no remote meeting");
        Check(g.TravelSchool(0), "travel directly to library");
        Check(g.AP == 4 && g.Minute == 720 && g.Pending == Encounter.None && g.Interact() && g.TalkingTo == 0 && g.AP == 4,
            "daytime movement and greeting free");
        Check(g.Spend(SchoolAction.Social, 0) && !g.Spend(SchoolAction.Social, 0) && g.AP == 3, "one meeting per day");
        Check(g.Spend(SchoolAction.Train) && g.Spend(SchoolAction.Study) && g.AP == 0 && !g.Spend(SchoolAction.Study), "AP cap");
        Check(g.StartErosion() && g.Minute == 960, "erosion start");
        Check(!g.TravelSchool(0), "campus pins cannot bypass dungeon");
        g.Leave(); g.NextDay(); g.Attend();
        Check(!g.AvailableToday(0) && g.AvailableToday(1), "Tuesday roster rotates");
        Check(g.TravelSchool(0), "travel directly to library");
        Check(!g.Greet(0) && !g.Spend(SchoolAction.Social, 0) && g.AP == 4, "absent in same room Tuesday");
        Check(g.TravelSchool(1), "travel directly to gym");
        Check(g.Interact() && g.TalkingTo == 1 && g.AP == 4, "another companion at different fixed room");
        Check(g.TravelSchool(-1) && g.TalkingTo == -1 && !g.Spend(SchoolAction.Social, 1), "moving ends conversation");
        g.StartErosion(); g.Leave(); g.NextDay(); g.Attend();
        Check(g.TravelSchool(0), "travel directly to library");
        Check(g.Interact() && g.TalkingTo == 0 && g.AP == 4, "same room Wednesday");
        Check(g.Spend(SchoolAction.Social, 0) && g.Party[0], "Ember recruited at second available day");
        Check(g.StartErosion() && g.X == 1 && g.Y == 3 && g.TalkingTo == -1, "begin expedition resets meeting");
        Check(g.Move(1, 0) && g.Move(1, 0) && g.Move(1, 0) && g.Pending == Encounter.Scout, "early ordinary battle");
        var scout = new Battle(g, g.Pending);
        Win(scout); g.Resolve(true);
        Go(g, 3, 8);
        Check(g.Interact() && g.SwitchOn, "west breaker stage");
        Go(g, 6, 3);
        Check(g.Interact() && g.IceOpen && g.Move(1, 0), "optional Ember shortcut");
        Go(g, 11, 10);
        Check(g.Pending == Encounter.Elite, "optional archive elite after breaker");
        var elite = new Battle(g, g.Pending);
        var foe = elite.Enemies[0];
        Check(elite.Use(Skill.Elemental, foe, PartKind.Arm) && elite.BonusUsed && foe.Broken(PartKind.Arm), "weakness / arm break");
        var actor = elite.Actor;
        Check(elite.Use(Skill.Elemental, foe, PartKind.Torso) && elite.Actor != actor, "no infinite weak bonus");
        Win(elite);
        g.Resolve(elite.Victory);
        Check(g.EliteDefeated && g.Essence == 6 && g.Level > 1, "elite reward and XP");
        Check(g.MakeContract(0) && g.MakeContract(1) && g.MakeContract(2), "multiple contracts");
        for (int i = 0; i < 5; i++) Check(g.Invest(0), "link investment");
        Check(g.Links[0] == 5 && g.Essence == 1 && g.Upgrade(), "threshold / shared pool / stat point");
        g.Leave(); g.NextDay(); g.Attend(); g.StartErosion();
        Check(g.EliteDefeated && g.SwitchOn && g.IceOpen && !g.ScoutDefeated, "keep first expedition progress");
        Go(g, 12, 5);
        Check(!g.Move(1, 0), "gate closed before relay");
        Go(g, 11, 6);
        Check(g.Interact() && g.RelayOn, "relay opens east wing");
        Go(g, 18, 8);
        Check(g.Pending == Encounter.FloorBoss, "deep boss");
        var boss = new Battle(g, g.Pending);
        Check(boss.FlameReady, "contract skill unlock");
        Win(boss);
        g.Resolve(boss.Victory);
        Check(g.BossDefeated && g.Interact() && g.CoreBroken, "boss then core");
        Check(g.Interact() && g.Cleared && g.Period == Period.Night, "stairs complete the floor sample");
        Check(g.NextDay() && g.Day == 5 && g.AP == 4 && g.SwitchOn && g.RelayOn && g.IceOpen && g.BossDefeated && g.CoreBroken, "day reset / persistent puzzle");
        var solo = new Campaign();
        solo.Attend(); solo.StartErosion();
        Go(solo, 4, 3);
        Check(solo.Pending == Encounter.Scout, "regular encounter");
        var regular = new Battle(solo, solo.Pending);
        Check(regular.Enemies.Count == 2, "multiple enemies");
        Win(regular);
        solo.Resolve(regular.Victory);
        Go(solo, 6, 3);
        Check(!solo.Interact() && !solo.IceOpen && !solo.Move(1, 0), "ice blocked without companion");
        Go(solo, 9, 10);
        Check(!solo.IceOpen && solo.Pending == Encounter.None, "solo detour");
        Go(solo, 11, 9);
        Check(!solo.Move(0, 1), "elite locked before breaker");
        Go(solo, 11, 6);
        Check(!solo.Interact() && !solo.RelayOn, "relay requires breaker");
        Go(solo, 10, 5);
        Check(solo.Pending == Encounter.Patrol && new Battle(solo, solo.Pending).Enemies[0].Name == "Glass Hound", "second regular encounter differs");
        solo.Resolve(true);
        solo.Minute = 1198;
        Check(!solo.Move(1, 0) && solo.Minute == 1200 && !solo.Inside && solo.Period == Period.Night, "20:00 forced return");
        Check(solo.NextDay() && !solo.ScoutDefeated && !solo.PatrolDefeated, "regular enemies respawn");
        var bypass = new Campaign();
        bypass.Attend(); bypass.StartErosion();
        Go(bypass, 3, 8);
        Check(bypass.Interact(), "solo breaker");
        Go(bypass, 11, 6);
        Check(bypass.Interact(), "solo relay");
        Go(bypass, 18, 8);
        var soloBoss = new Battle(bypass, bypass.Pending);
        Win(soloBoss);
        bypass.Resolve(soloBoss.Victory);
        Check(bypass.Interact() && bypass.Interact() && bypass.Cleared && !bypass.EliteDefeated && !bypass.IceOpen,
            "solo route beats entire map without elite or shortcut");
        Check(Math.Abs(Battle.ActionValue(10000, 100) - 100) < .001 &&
            Math.Abs(Battle.ActionValue(10000, 200) - 50) < .001, "AV speed scaling");
        var a = new Fighter("Guard test", false, 100, 20, 100, 2, 2, Element.Spark);
        a.Gauge = 5000; Battle.AdvanceGauge(a, 20);
        Check(a.Wait == 30, "advance uses full 10000 gauge");
        var guard = new Battle(new Campaign(), Encounter.FloorBoss);
        int hp = guard.Allies[0].Hp;
        Check(guard.Use(Skill.GuardHead) && hp - guard.Allies[0].Hp == 8, "matching guard reduces next hit");
        var expiry = new Campaign { Day = Campaign.Days, Period = Period.Night };
        Check(expiry.NextDay() && expiry.Period == Period.Finished && !expiry.NextDay(), "year hard limit");
        var roster = new Campaign(); roster.Attend();
        roster.Bonds[2] = 2;
        Check(roster.Dispatch(2) && !roster.ToggleParty(2), "reserve quest occupies companion");
        roster.StartErosion(); roster.Leave(); roster.NextDay();
        Check(roster.ReserveXp[2] == 15 && !roster.Jobs[2], "reserve quest payout");
        var full = new Campaign { Bonds = Enumerable.Repeat(2, 9).ToArray() };
        Check(full.ToggleParty(0) && full.ToggleParty(3) && full.ToggleParty(8) && !full.ToggleParty(1), "max four with leader");
        Check(new Battle(full, Encounter.Scout).Allies.Count == 4 && full.ToggleParty(8) && full.ToggleParty(1), "new roster enters battle");
        var walk = new Campaign(); walk.Attend();
        for (int i = 0; i < Campaign.CompanionCount; i++)
            Check(walk.TravelSchool(i) && walk.CurrentSchoolRoom == i && walk.X == Campaign.RoomX(i) && walk.Y == Campaign.RoomY(i), "direct campus destination " + i);
        Check(walk.AP == 4 && walk.Minute == 720 && !walk.Inside && walk.Pending == Encounter.None, "all nine pins free without encounters");
        walk.StartErosion(); walk.Leave();
        Check(!walk.Move(1,0) && !walk.TravelSchool(0) && !walk.Greet(0) && !walk.Spend(SchoolAction.Social, 0), "school closes at night");
        var shortcut = new Campaign(); shortcut.Attend(); shortcut.Bonds[0] = 2; shortcut.ToggleParty(0); shortcut.StartErosion();
        Go(shortcut, 6, 3);
        Check(shortcut.Interact() && shortcut.IceOpen && !shortcut.SwitchOn, "fresh-floor companion route");
        Go(shortcut, 11, 6);
        Check(shortcut.Interact() && shortcut.RelayOn && !shortcut.SwitchOn && shortcut.Minute < 960 + 77, "shortcut saves time even on first visit");
        var old = new Campaign { Bonds = new[] { 2, 1, 0 }, ReserveXp = new[] { 11, 0, 0 },
            Party = new[] { true, false, false }, Jobs = new bool[3], LastSocialDay = null, BossDefeated = true };
        old.UpgradeSave();
        Check(old.Party.Length == 9 && old.Party[0] && old.ReserveXp[0] == 11 && old.RelayOn && old.LastSocialDay.Length == 9, "old save upgraded");
        Console.WriteLine("Passed " + checks + " checks.");
    }

    // Use legal adjacent moves; avoid incidental encounters until explicitly requested.
    static void Go(Campaign g, int x, int y)
    {
        var queue = new System.Collections.Generic.Queue<(int x, int y, string steps)>();
        var seen = new System.Collections.Generic.HashSet<(int, int)> { (g.X, g.Y) };
        queue.Enqueue((g.X, g.Y, ""));
        int[] dx = { 1, -1, 0, 0 }, dy = { 0, 0, 1, -1 };
        while (queue.Count > 0)
        {
            var n = queue.Dequeue();
            if (n.x == x && n.y == y)
            {
                foreach (var c in n.steps) Check(g.Move(dx[c - '0'], dy[c - '0']), "legal path step to " + x + "," + y);
                return;
            }
            for (int i = 0; i < 4; i++)
            {
                int xx = n.x + dx[i], yy = n.y + dy[i];
                if (Campaign.Wall(xx, yy) || !seen.Add((xx, yy))) continue;
                var o = g.ObjectAt(xx, yy);
                if (o == Place.Ice || o == Place.Gate && !g.RelayOn || o == Place.Stairs && !g.CoreBroken) continue;
                if ((xx != x || yy != y) && (o == Place.Scout || o == Place.Patrol || o == Place.Elite || o == Place.FloorBoss)) continue;
                queue.Enqueue((xx, yy, n.steps + (char)('0' + i)));
            }
        }
        throw new Exception("Unreachable: " + x + "," + y);
    }

    static void Win(Battle b)
    {
        for (int turn = 0; turn < 40 && !b.Done; turn++)
        {
            var enemy = b.Enemies.First(e => e.Alive);
            var leader = b.Actor;
            if (leader.Hp <= 40 && b.RecoveryRemaining > 0) b.Use(Skill.Recover);
            else if (!enemy.Broken(PartKind.Arm))
                b.Use(Skill.Elemental, enemy, PartKind.Arm);
            else b.Use(Skill.Elemental, enemy, PartKind.Torso);
        }
        Check(b.Done && b.Victory, "battle victory");
    }
}
