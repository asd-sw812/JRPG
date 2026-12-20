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
        Check(g.Spend(SchoolAction.Social, 0) && g.Spend(SchoolAction.Social, 0) && g.Party[0], "recruit Ember");
        Check(g.Spend(SchoolAction.Train) && g.AP == 0 && !g.Spend(SchoolAction.Study), "AP cap");
        Check(g.StartErosion() && g.Minute == 960, "erosion start");
        Check(g.Move(0, -1) && g.Move(0, -1) && g.Interact() && g.SwitchOn, "breaker");
        Check(g.Move(1, 0) && g.Move(1, 0) && g.Move(1, 0) && g.Move(1, 0) && g.Move(1, 0) && g.Move(1, 0), "north route");
        Check(g.Pending == Encounter.Elite, "contact starts elite");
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
        Check(g.Move(0, 1) && g.Move(0, 1) && g.Move(-1, 0) && g.Interact() && g.IceOpen, "optional companion shortcut");
        Check(g.Move(1, 0) && g.Move(1, 0) && g.Pending == Encounter.FloorBoss, "boss door");
        var boss = new Battle(g, g.Pending);
        Check(boss.FlameReady, "contract skill unlock");
        Win(boss);
        g.Resolve(boss.Victory);
        Check(g.BossDefeated && g.Interact() && g.CoreBroken, "boss then core");
        Check(g.Interact() && g.Cleared && g.Period == Period.Night, "stairs complete the floor sample");
        Check(g.NextDay() && g.Day == 2 && g.AP == 4 && g.SwitchOn && g.IceOpen && g.BossDefeated && g.CoreBroken, "day reset / persistent puzzle");
        var solo = new Campaign();
        solo.Attend(); solo.StartErosion();
        solo.Move(1, 0); solo.Move(1, 0);
        Check(solo.Pending == Encounter.Scout, "regular encounter");
        var regular = new Battle(solo, solo.Pending);
        Check(regular.Enemies.Count == 2, "multiple enemies");
        Win(regular);
        solo.Resolve(regular.Victory);
        Check(solo.Move(1, 0) && !solo.Interact() && !solo.IceOpen && !solo.Move(1, 0), "ice still blocked without companion");
        Check(solo.Move(0, -1) && solo.Move(0, -1) && solo.Move(1, 0), "solo detour allowed");
        solo.Minute = 1198;
        Check(!solo.Move(1, 0) && solo.Minute == 1200 && !solo.Inside && solo.Period == Period.Night, "20:00 forced return");
        Check(solo.NextDay() && !solo.ScoutDefeated, "regular enemy respawn");
        var soloBoss = new Battle(new Campaign(), Encounter.FloorBoss);
        Win(soloBoss);
        Check(soloBoss.Victory, "boss possible without a companion");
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
        Console.WriteLine("Passed " + checks + " checks.");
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
