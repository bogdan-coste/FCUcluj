package bogdancoste.generator;

import org.springframework.stereotype.Component;
import com.fasterxml.jackson.databind.ObjectMapper;

import java.util.*;

@Component
public class WyscoutMockGenerator {

    private static final Random random = new Random();

    private static final int HISTORY_MATCHES = 20;

    private static final double FORM_POOR    = 0.35;
    private static final double FORM_AVERAGE = 0.90;
    private static final double FORM_GREAT   = 1.35;
    private static final double FORM_ELITE   = 1.85;

    public static String generateMockJson() {
        try {
            ObjectMapper mapper = new ObjectMapper();
            WyscoutMockGenerator generator = new WyscoutMockGenerator();
            return mapper.writeValueAsString(generator.getFullTeamData());
        } catch (Exception e) {
            return "{\"error\": \"Could not generate JSON\"}";
        }
    }

    private static final String[] POSITION_NAMES = {
            "Goalkeeper", "Left Back", "Left Centre Back", "Right Centre Back", "Right Back",
            "Defensive Midfielder", "Left Centre Midfielder", "Right Centre Midfielder",
            "Left Winger", "Right Winger", "Striker",
            "Attacking Midfielder", "Striker", "Left Back", "Goalkeeper", "Defensive Midfielder"
    };

    private static final String[] POSITION_CODES = {
            "gk", "lb", "lcb", "rcb", "rb", "dmf", "lcmf", "rcmf", "lw", "rw", "cf",
            "amf", "cf", "lb", "gk", "dmf"
    };

    private final double[] playerSkillTier = new double[16];

    public WyscoutMockGenerator() {
        double[] presetTiers = {1.05, 1.15, 1.10, 0.95, 1.00, 1.20, 1.08, 0.92,
                1.25, 1.18, 1.22, 1.05, 0.88, 0.85, 0.95, 0.90};
        for (int i = 0; i < 16; i++) {
            // Wider skill tier jitter so players feel more distinct match-to-match
            playerSkillTier[i] = presetTiers[i] + randomDouble(-0.12, 0.12);
        }
    }

    public Map<String, Object> getFullTeamData() {
        long matchId = 5715749L;
        long teamId = 97811L;
        String teamName = "Universitatea Cluj";
        long basePlayerId = 1102330L;

        return buildSingleMatch(matchId, teamId, teamName, basePlayerId, false);
    }

    public List<Map<String, Object>> getFullHistoryData() {
        List<Map<String, Object>> allMatches = new ArrayList<>();
        long teamId = 97811L;
        String teamName = "Universitatea Cluj";
        long basePlayerId = 1102330L;

        for (int mCount = 0; mCount < HISTORY_MATCHES; mCount++) {
            long matchId = 5715749L + mCount;
            allMatches.add(buildSingleMatch(matchId, teamId, teamName, basePlayerId, true));
        }

        return allMatches;
    }

    private Map<String, Object> buildSingleMatch(long matchId, long teamId, String teamName,
                                                 long basePlayerId, boolean allowRotation) {
        List<Map<String, Object>> players = new ArrayList<>();

        boolean[] isStarter = new boolean[16];
        int[] minutesArr = new int[16];

        for (int i = 0; i < 11; i++) isStarter[i] = true;

        if (allowRotation) {
            if (random.nextDouble() < 0.30) {
                int restIdx = randomInt(0, 10);
                int promoteIdx = pickRotationCandidate(restIdx);
                isStarter[restIdx] = false;
                isStarter[promoteIdx] = true;
            }
            if (random.nextDouble() < 0.15) {
                int restIdx = randomInt(0, 10);
                int promoteIdx = pickRotationCandidate(restIdx);
                if (!isStarter[promoteIdx]) {
                    isStarter[restIdx] = false;
                    isStarter[promoteIdx] = true;
                }
            }
        }

        for (int i = 0; i < 16; i++) {
            if (isStarter[i]) {
                minutesArr[i] = (random.nextDouble() < 0.75) ? 95 : randomInt(60, 88);
            } else if (i < 14) {
                if (allowRotation) {
                    minutesArr[i] = (random.nextDouble() < 0.55) ? randomInt(8, 38) : 0;
                } else {
                    minutesArr[i] = randomInt(15, 45);
                }
            } else {
                minutesArr[i] = (allowRotation && random.nextDouble() < 0.20) ? randomInt(5, 25) : 0;
            }
        }

        double teamPossession = randomDouble(0.25, 0.75);
        double gamePace = randomDouble(0.80, 1.25);

        for (int i = 0; i < 16; i++) {
            int minutes = minutesArr[i];

            List<Map<String, Object>> positionsArray = new ArrayList<>();
            if (minutes > 0) {
                Map<String, Object> posWrapper = new LinkedHashMap<>();
                Map<String, Object> posInner = new LinkedHashMap<>();
                posInner.put("name", POSITION_NAMES[i]);
                posInner.put("code", POSITION_CODES[i]);
                posWrapper.put("position", posInner);
                posWrapper.put("percent", 100);
                positionsArray.add(posWrapper);
            }

            double formFactor = sampleFormFactor();
            double tierFactor = playerSkillTier[i];

            players.add(generateStrictPlayer(
                    basePlayerId + i, matchId, positionsArray, minutes, formFactor, tierFactor, teamPossession, gamePace));
        }

        Map<String, Object> teamObj = new LinkedHashMap<>();
        teamObj.put("id", teamId);
        teamObj.put("name", teamName);

        Map<String, Object> rootElement = new LinkedHashMap<>();
        rootElement.put("team", teamObj);
        rootElement.put("players", players);

        return rootElement;
    }

    private int pickRotationCandidate(int starterIdx) {
        String starterCode = POSITION_CODES[starterIdx];
        List<Integer> sameCode = new ArrayList<>();
        List<Integer> anyBackup = new ArrayList<>();
        for (int j = 11; j < 16; j++) {
            anyBackup.add(j);
            if (POSITION_CODES[j].equals(starterCode)) sameCode.add(j);
        }
        if (!sameCode.isEmpty()) return sameCode.get(random.nextInt(sameCode.size()));
        return anyBackup.get(random.nextInt(anyBackup.size()));
    }

    private double sampleFormFactor() {
        double r = random.nextDouble();
        // Wider jitter on each tier so form feels less clustered
        if (r < 0.15) return FORM_POOR    + randomDouble(-0.08, 0.15);
        if (r < 0.65) return FORM_AVERAGE + randomDouble(-0.18, 0.18);
        if (r < 0.90) return FORM_GREAT   + randomDouble(-0.15, 0.18);
        return FORM_ELITE + randomDouble(-0.15, 0.25);
    }

    private static int randomInt(int min, int max) {
        if (max < min) max = min;
        return random.nextInt((max - min) + 1) + min;
    }

    private static double randomDouble(double min, double max) {
        return min + (max - min) * random.nextDouble();
    }

    /**
     * Generates a bell-curve distributed integer.
     */
    private static int randomGaussianInt(double mean, double stdDev, int min, int max) {
        double gaussian = random.nextGaussian();
        int value = (int) Math.round(mean + (gaussian * stdDev));
        return Math.max(min, Math.min(max, value));
    }

    /**
     * Poisson distribution for rare events (Goals, Assists, Cards).
     */
    private static int getPoissonRandom(double lambda) {
        double L = Math.exp(-lambda);
        double p = 1.0;
        int k = 0;
        do {
            k++;
            p *= random.nextDouble();
        } while (p > L);
        return k - 1;
    }

    /**
     * FIX 1: Noise window widened from ±10% to ±30%.
     * This is the single biggest driver of variance — every scaled stat benefits.
     */
    private static int scaleInt(int base, double form, double tier, double contextMod) {
        double noise = randomDouble(0.70, 1.35);
        return Math.max(0, (int) Math.round(base * form * tier * contextMod * noise));
    }

    private static double scaleDouble(double base, double form, double tier, double contextMod) {
        double noise = randomDouble(0.70, 1.35);
        return Math.max(0.0, base * form * tier * contextMod * noise);
    }

    public static Map<String, Object> generateStrictPlayer(
            long playerId, long matchId, List<Map<String, Object>> positions,
            int minutes, double formFactor, double tierFactor, double teamPossession, double gamePace) {

        boolean played = minutes > 0;

        /**
         * FIX 2: Non-linear (sqrt) minute ratio.
         * Old: 30 min → ratio 0.32 (very harsh on subs).
         * New: 30 min → ratio 0.56 — impact subs can now realistically score or assist.
         */
        double minRatio = played ? Math.min(Math.sqrt(minutes / 95.0), 1.0) : 0.0;

        String posCode = "cmf";
        if (positions != null && !positions.isEmpty()) {
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> posObj = (Map<String, Object>) positions.get(0).get("position");
                if (posObj != null && posObj.get("code") != null) {
                    posCode = posObj.get("code").toString().toLowerCase();
                }
            } catch (Exception ignored) {}
        }

        // Context Modifiers
        double passMod = (teamPossession / 0.50) * gamePace;
        double defMod = ((1.0 - teamPossession) / 0.50) * gamePace;
        double attackMod = formFactor * tierFactor * passMod;

        int goals=0, assists=0, passes=0, succPasses=0, duels=0, duelsWon=0;
        int defDuelsWon=0, recoveries=0, interceptions=0, oppHalfRec=0;
        int smartPasses=0, keyPasses=0, succProgPasses=0;
        int progRun=0, succDribbles=0, touchInBox=0, shots=0, shotsOnTarget=0;
        int clearances=0, shotsBlocked=0, aerialDuelsWon=0, succLinkup=0;
        int receivedPass=0, foulsSuffered=0, succCrosses=0;
        int accelerations=0, lateralPasses=0, redCards=0, penalties=0;
        double xgShot=0.0, xgAssist=0.0;

        /**
         * FIX 3: All randomGaussianInt σ values doubled (or more) throughout every position block.
         * Means stay realistic; σ widening creates genuine outlier stat lines.
         * FIX 4: Poisson lambdas raised to match real football rates:
         *   CF goals: 0.45 → 0.70, AMF assists: 0.35 → 0.55, etc.
         */

        if (posCode.equals("cf")) {
            boolean isTargetMan = (playerId % 2 == 0);

            goals          = getPoissonRandom(0.70 * attackMod);   // was 0.45
            xgShot         = scaleDouble(randomGaussianInt(70, 35, 15, 140) / 100.0, formFactor, tierFactor, 1.0); // σ: 20→35
            shots          = scaleInt(randomGaussianInt(4, 3, 0, 10), formFactor, tierFactor, 1.0);  // σ: 1.5→3
            shotsOnTarget  = Math.min(shots, scaleInt(randomGaussianInt(2, 2, 0, 7), formFactor, tierFactor, 1.0));
            touchInBox     = scaleInt(randomGaussianInt(8, 5, 1, 20), formFactor, tierFactor, passMod);  // σ: 3→5
            receivedPass   = scaleInt(randomGaussianInt(32, 14, 10, 60), formFactor, tierFactor, passMod); // σ: 8→14
            foulsSuffered  = getPoissonRandom(2.0 * formFactor);  // was 1.5

            if (isTargetMan) {
                aerialDuelsWon = scaleInt(randomGaussianInt(6, 4, 0, 14), formFactor, tierFactor, 1.0);  // σ: 2→4
                succLinkup     = scaleInt(randomGaussianInt(5, 3, 0, 12), formFactor, tierFactor, passMod);
                passes         = scaleInt(randomGaussianInt(26, 9, 8, 48), formFactor, tierFactor, passMod);  // σ: 5→9
            } else {
                aerialDuelsWon = scaleInt(randomGaussianInt(1, 2, 0, 6), formFactor, tierFactor, 1.0);
                succLinkup     = scaleInt(randomGaussianInt(2, 2, 0, 8), formFactor, tierFactor, passMod);
                passes         = scaleInt(randomGaussianInt(18, 7, 5, 36), formFactor, tierFactor, passMod);
            }

            duels       = scaleInt(randomGaussianInt(26, 9, 10, 48), formFactor, tierFactor, 1.0);  // σ: 5→9
            duelsWon    = scaleInt(randomGaussianInt(13, 6, 3, 26), formFactor, tierFactor, 1.0);   // σ: 3→6
            defDuelsWon = scaleInt(randomGaussianInt(2, 2, 0, 8), formFactor, tierFactor, defMod);
            recoveries  = scaleInt(randomGaussianInt(5, 4, 0, 14), formFactor, tierFactor, defMod);
            assists     = getPoissonRandom(0.22 * attackMod);   // was 0.15
            xgAssist    = scaleDouble(0.18, formFactor, tierFactor, passMod);
            keyPasses   = getPoissonRandom(1.1 * formFactor);   // was 0.8

        } else if (posCode.equals("amf")) {
            assists        = getPoissonRandom(0.55 * attackMod);  // was 0.35
            xgAssist       = scaleDouble(0.45, formFactor, tierFactor, passMod);
            smartPasses    = scaleInt(randomGaussianInt(6, 4, 0, 14), formFactor, tierFactor, passMod);  // σ: 2→4
            keyPasses      = scaleInt(randomGaussianInt(3, 2, 0, 8), formFactor, tierFactor, passMod);   // σ: 1→2
            succProgPasses = scaleInt(randomGaussianInt(12, 5, 3, 24), formFactor, tierFactor, passMod); // σ: 3→5
            progRun        = scaleInt(randomGaussianInt(5, 4, 0, 14), formFactor, tierFactor, passMod);  // σ: 2→4
            succDribbles   = scaleInt(randomGaussianInt(4, 3, 0, 12), formFactor, tierFactor, 1.0);
            touchInBox     = scaleInt(randomGaussianInt(5, 3, 0, 12), formFactor, tierFactor, passMod);
            shots          = scaleInt(randomGaussianInt(3, 2, 0, 8), formFactor, tierFactor, 1.0);
            shotsOnTarget  = Math.min(shots, scaleInt(randomGaussianInt(1, 2, 0, 5), formFactor, tierFactor, 1.0));
            xgShot         = scaleDouble(0.30, formFactor, tierFactor, 1.0);
            goals          = getPoissonRandom(0.30 * attackMod);  // was 0.20

            passes      = scaleInt(randomGaussianInt(68, 18, 30, 110), formFactor, tierFactor, passMod); // σ: 10→18
            duels       = scaleInt(randomGaussianInt(23, 7, 8, 40), formFactor, tierFactor, 1.0);
            duelsWon    = scaleInt(randomGaussianInt(11, 5, 3, 24), formFactor, tierFactor, 1.0);
            defDuelsWon = scaleInt(randomGaussianInt(4, 4, 0, 14), formFactor, tierFactor, defMod);
            recoveries  = scaleInt(randomGaussianInt(11, 5, 3, 24), formFactor, tierFactor, defMod);
            interceptions = scaleInt(randomGaussianInt(2, 2, 0, 8), formFactor, tierFactor, defMod);
            lateralPasses = scaleInt(randomGaussianInt(15, 5, 5, 28), formFactor, tierFactor, passMod);
            accelerations = scaleInt(randomGaussianInt(4, 2, 0, 10), formFactor, tierFactor, 1.0);

        } else if (posCode.contains("cmf")) {
            boolean isPlaymaker = (playerId % 2 == 0);

            assists        = getPoissonRandom(0.22 * attackMod);  // was 0.15
            xgAssist       = scaleDouble(0.28, formFactor, tierFactor, passMod);

            if (isPlaymaker) {
                passes         = scaleInt(randomGaussianInt(78, 20, 35, 130), formFactor, tierFactor, passMod); // σ: 12→20
                smartPasses    = scaleInt(randomGaussianInt(5, 3, 0, 14), formFactor, tierFactor, passMod);
                succProgPasses = scaleInt(randomGaussianInt(13, 5, 4, 26), formFactor, tierFactor, passMod);
            } else {
                passes      = scaleInt(randomGaussianInt(62, 17, 25, 100), formFactor, tierFactor, passMod);
                progRun     = scaleInt(randomGaussianInt(5, 4, 0, 14), formFactor, tierFactor, passMod);
                defDuelsWon = scaleInt(randomGaussianInt(9, 4, 2, 20), formFactor, tierFactor, defMod);
            }

            keyPasses      = scaleInt(randomGaussianInt(2, 2, 0, 7), formFactor, tierFactor, passMod);
            succDribbles   = scaleInt(randomGaussianInt(2, 2, 0, 8), formFactor, tierFactor, 1.0);
            duels          = scaleInt(randomGaussianInt(23, 7, 8, 44), formFactor, tierFactor, 1.0);
            duelsWon       = scaleInt(randomGaussianInt(12, 5, 3, 26), formFactor, tierFactor, 1.0);
            recoveries     = scaleInt(randomGaussianInt(16, 6, 5, 34), formFactor, tierFactor, defMod);
            interceptions  = scaleInt(randomGaussianInt(5, 4, 0, 16), formFactor, tierFactor, defMod);
            oppHalfRec     = scaleInt(randomGaussianInt(3, 3, 0, 12), formFactor, tierFactor, defMod);
            lateralPasses  = scaleInt(randomGaussianInt(16, 5, 6, 30), formFactor, tierFactor, passMod);
            accelerations  = scaleInt(randomGaussianInt(3, 2, 0, 8), formFactor, tierFactor, 1.0);

        } else if (posCode.equals("lw") || posCode.equals("rw")) {
            goals          = getPoissonRandom(0.45 * attackMod);  // was 0.30
            assists        = getPoissonRandom(0.38 * attackMod);  // was 0.25
            xgShot         = scaleDouble(0.40, formFactor, tierFactor, 1.0);
            xgAssist       = scaleDouble(0.35, formFactor, tierFactor, passMod);
            succCrosses    = scaleInt(randomGaussianInt(3, 3, 0, 12), formFactor, tierFactor, passMod);  // σ: 1.5→3
            accelerations  = scaleInt(randomGaussianInt(5, 3, 0, 14), formFactor, tierFactor, 1.0);
            lateralPasses  = scaleInt(randomGaussianInt(13, 5, 4, 26), formFactor, tierFactor, passMod);
            succProgPasses = scaleInt(randomGaussianInt(10, 4, 2, 22), formFactor, tierFactor, passMod);
            progRun        = scaleInt(randomGaussianInt(7, 4, 1, 18), formFactor, tierFactor, passMod);
            succDribbles   = scaleInt(randomGaussianInt(6, 4, 0, 16), formFactor, tierFactor, 1.0);  // σ: 2→4
            touchInBox     = scaleInt(randomGaussianInt(6, 4, 0, 16), formFactor, tierFactor, passMod);
            shots          = scaleInt(randomGaussianInt(3, 2, 0, 8), formFactor, tierFactor, 1.0);
            shotsOnTarget  = Math.min(shots, scaleInt(randomGaussianInt(1, 2, 0, 5), formFactor, tierFactor, 1.0));
            keyPasses      = scaleInt(randomGaussianInt(2, 2, 0, 8), formFactor, tierFactor, passMod);
            smartPasses    = scaleInt(randomGaussianInt(2, 2, 0, 7), formFactor, tierFactor, passMod);

            passes      = scaleInt(randomGaussianInt(36, 14, 12, 68), formFactor, tierFactor, passMod); // σ: 8→14
            duels       = scaleInt(randomGaussianInt(26, 9, 8, 50), formFactor, tierFactor, 1.0);
            duelsWon    = scaleInt(randomGaussianInt(12, 5, 3, 28), formFactor, tierFactor, 1.0);
            defDuelsWon = scaleInt(randomGaussianInt(3, 3, 0, 12), formFactor, tierFactor, defMod);
            recoveries  = scaleInt(randomGaussianInt(10, 5, 2, 24), formFactor, tierFactor, defMod);

        } else if (posCode.contains("cb")) {
            clearances     = scaleInt(randomGaussianInt(7, 5, 1, 22), formFactor, tierFactor, defMod);   // σ: 2.5→5
            shotsBlocked   = getPoissonRandom(1.8 * defMod);   // was 1.2
            aerialDuelsWon = scaleInt(randomGaussianInt(6, 4, 0, 16), formFactor, tierFactor, defMod);
            interceptions  = scaleInt(randomGaussianInt(9, 5, 2, 22), formFactor, tierFactor, defMod);   // σ: 2.5→5
            defDuelsWon    = scaleInt(randomGaussianInt(11, 5, 2, 24), formFactor, tierFactor, defMod);  // σ: 3→5

            passes      = scaleInt(randomGaussianInt(62, 20, 20, 110), formFactor, tierFactor, passMod); // σ: 12→20
            duels       = scaleInt(randomGaussianInt(21, 7, 6, 40), formFactor, tierFactor, defMod);
            duelsWon    = scaleInt(randomGaussianInt(15, 6, 4, 32), formFactor, tierFactor, defMod);
            recoveries  = scaleInt(randomGaussianInt(24, 7, 8, 44), formFactor, tierFactor, defMod);     // σ: 4→7
            oppHalfRec  = scaleInt(randomGaussianInt(1, 2, 0, 7), formFactor, tierFactor, defMod);
            succProgPasses = scaleInt(randomGaussianInt(5, 4, 0, 16), formFactor, tierFactor, passMod);
            lateralPasses  = scaleInt(randomGaussianInt(21, 7, 6, 44), formFactor, tierFactor, passMod); // σ: 4→7

        } else if (posCode.contains("dm")) {
            interceptions  = scaleInt(randomGaussianInt(10, 5, 2, 24), formFactor, tierFactor, defMod);  // σ: 2.5→5
            oppHalfRec     = scaleInt(randomGaussianInt(6, 4, 0, 16), formFactor, tierFactor, defMod);
            defDuelsWon    = scaleInt(randomGaussianInt(12, 5, 3, 26), formFactor, tierFactor, defMod);  // σ: 3→5
            smartPasses    = scaleInt(randomGaussianInt(3, 2, 0, 10), formFactor, tierFactor, passMod);
            succProgPasses = scaleInt(randomGaussianInt(10, 4, 2, 22), formFactor, tierFactor, passMod);
            keyPasses      = scaleInt(randomGaussianInt(1, 2, 0, 6), formFactor, tierFactor, passMod);

            passes         = scaleInt(randomGaussianInt(78, 20, 35, 130), formFactor, tierFactor, passMod); // σ: 12→20
            duels          = scaleInt(randomGaussianInt(28, 7, 10, 50), formFactor, tierFactor, defMod);
            duelsWon       = scaleInt(randomGaussianInt(18, 6, 5, 36), formFactor, tierFactor, defMod);
            recoveries     = scaleInt(randomGaussianInt(26, 7, 10, 48), formFactor, tierFactor, defMod);  // σ: 4→7
            lateralPasses  = scaleInt(randomGaussianInt(17, 5, 5, 34), formFactor, tierFactor, passMod);
            aerialDuelsWon = scaleInt(randomGaussianInt(3, 3, 0, 10), formFactor, tierFactor, defMod);

        } else if (posCode.equals("lb") || posCode.equals("rb") || posCode.equals("lwb") || posCode.equals("rwb")) {
            succCrosses    = scaleInt(randomGaussianInt(2, 3, 0, 10), formFactor, tierFactor, passMod);  // σ: 1.5→3
            accelerations  = scaleInt(randomGaussianInt(4, 3, 0, 12), formFactor, tierFactor, 1.0);
            lateralPasses  = scaleInt(randomGaussianInt(16, 5, 5, 32), formFactor, tierFactor, passMod);
            progRun        = scaleInt(randomGaussianInt(6, 4, 0, 16), formFactor, tierFactor, passMod);
            succProgPasses = scaleInt(randomGaussianInt(10, 4, 2, 22), formFactor, tierFactor, passMod);
            succDribbles   = scaleInt(randomGaussianInt(2, 3, 0, 10), formFactor, tierFactor, 1.0);
            keyPasses      = scaleInt(randomGaussianInt(1, 2, 0, 7), formFactor, tierFactor, passMod);
            xgAssist       = scaleDouble(0.18, formFactor, tierFactor, passMod);
            assists        = getPoissonRandom(0.15 * attackMod);  // was 0.10

            passes      = scaleInt(randomGaussianInt(57, 17, 20, 100), formFactor, tierFactor, passMod); // σ: 10→17
            duels       = scaleInt(randomGaussianInt(25, 7, 8, 46), formFactor, tierFactor, defMod);
            duelsWon    = scaleInt(randomGaussianInt(14, 5, 4, 30), formFactor, tierFactor, defMod);
            recoveries  = scaleInt(randomGaussianInt(17, 5, 5, 34), formFactor, tierFactor, defMod);
            interceptions  = scaleInt(randomGaussianInt(7, 4, 0, 18), formFactor, tierFactor, defMod);
            defDuelsWon    = scaleInt(randomGaussianInt(8, 4, 1, 20), formFactor, tierFactor, defMod);
            aerialDuelsWon = scaleInt(randomGaussianInt(2, 3, 0, 10), formFactor, tierFactor, defMod);

        } else if (posCode.equals("gk")) {
            passes        = scaleInt(randomGaussianInt(30, 10, 8, 58), formFactor, tierFactor, passMod);  // σ: 6→10
            recoveries    = scaleInt(randomGaussianInt(5, 4, 0, 14), formFactor, tierFactor, defMod);
            clearances    = scaleInt(randomGaussianInt(2, 3, 0, 10), formFactor, tierFactor, defMod);
            lateralPasses = scaleInt(randomGaussianInt(4, 3, 0, 12), formFactor, tierFactor, passMod);
        }

        // --- CHAOS FACTOR (Rare Outliers) ---
        if (played) {
            if (random.nextDouble() < 0.01) {
                redCards = 1;
                minutes = Math.max(10, (int)(minutes * randomDouble(0.2, 0.8)));
                minRatio = Math.min(Math.sqrt(minutes / 95.0), 1.0);
            }

            if (posCode.contains("cb") && random.nextDouble() < 0.02) {
                goals += 1;
                shots += 1;
                shotsOnTarget += 1;
                xgShot += 0.45;
            }

            if ((posCode.equals("cf") || posCode.equals("amf")) && goals > 0 && random.nextDouble() < 0.10) {
                penalties = 1;
                xgShot += 0.79;
            }

            // Bonus: 5% chance any attacker has a standout dribbling game
            if ((posCode.equals("lw") || posCode.equals("rw") || posCode.equals("cf")) && random.nextDouble() < 0.05) {
                succDribbles += randomInt(3, 6);
            }
        }

        // --- APPLY MINUTE RATIOS FOR SUBSTITUTES ---
        if (!played) {
            goals=0; assists=0; passes=0; duels=0; duelsWon=0; defDuelsWon=0; recoveries=0;
            interceptions=0; oppHalfRec=0; smartPasses=0; keyPasses=0;
            succProgPasses=0; progRun=0; succDribbles=0; touchInBox=0; shots=0;
            shotsOnTarget=0; clearances=0; shotsBlocked=0; aerialDuelsWon=0; succLinkup=0;
            receivedPass=0; foulsSuffered=0; succCrosses=0; accelerations=0;
            lateralPasses=0; xgShot=0.0; xgAssist=0.0; redCards=0; penalties=0;
        } else if (minRatio < 0.95) {
            goals          = (int) Math.round(goals * minRatio);
            assists        = (int) Math.round(assists * minRatio);
            passes         = (int) Math.round(passes * minRatio);
            duels          = (int) Math.round(duels * minRatio);
            duelsWon       = (int) Math.round(duelsWon * minRatio);
            defDuelsWon    = (int) Math.round(defDuelsWon * minRatio);
            recoveries     = (int) Math.round(recoveries * minRatio);
            interceptions  = (int) Math.round(interceptions * minRatio);
            oppHalfRec     = (int) Math.round(oppHalfRec * minRatio);
            smartPasses    = (int) Math.round(smartPasses * minRatio);
            keyPasses      = (int) Math.round(keyPasses * minRatio);
            succProgPasses = (int) Math.round(succProgPasses * minRatio);
            progRun        = (int) Math.round(progRun * minRatio);
            succDribbles   = (int) Math.round(succDribbles * minRatio);
            touchInBox     = (int) Math.round(touchInBox * minRatio);
            shots          = (int) Math.round(shots * minRatio);
            shotsOnTarget  = (int) Math.round(shotsOnTarget * minRatio);
            clearances     = (int) Math.round(clearances * minRatio);
            shotsBlocked   = (int) Math.round(shotsBlocked * minRatio);
            aerialDuelsWon = (int) Math.round(aerialDuelsWon * minRatio);
            succLinkup     = (int) Math.round(succLinkup * minRatio);
            receivedPass   = (int) Math.round(receivedPass * minRatio);
            foulsSuffered  = (int) Math.round(foulsSuffered * minRatio);
            succCrosses    = (int) Math.round(succCrosses * minRatio);
            accelerations  = (int) Math.round(accelerations * minRatio);
            lateralPasses  = (int) Math.round(lateralPasses * minRatio);
            xgShot         = xgShot * minRatio;
            xgAssist       = xgAssist * minRatio;
        }

        // --- FINAL LOGICAL INVARIANTS ---
        double passAccuracy;
        if (posCode.equals("gk")) passAccuracy = randomDouble(0.82, 0.95);
        else if (posCode.contains("cb") || posCode.contains("dm")) passAccuracy = randomDouble(0.78, 0.93);
        else if (posCode.contains("cmf") || posCode.equals("amf")) passAccuracy = randomDouble(0.74, 0.90);
        else passAccuracy = randomDouble(0.62, 0.85);  // wider range for attacking positions

        succPasses = Math.min(passes, (int) Math.round(passes * passAccuracy));
        shotsOnTarget = Math.min(shotsOnTarget, shots);
        if (shots > 0 && shotsOnTarget == 0 && goals > 0) shotsOnTarget = Math.min(goals + randomInt(0, 1), shots);
        goals = Math.min(goals, Math.max(shotsOnTarget, 0));
        duelsWon = Math.min(duelsWon, duels);
        defDuelsWon = Math.min(defDuelsWon, duelsWon);

        double expectedYellows = posCode.contains("dm") || posCode.contains("cb") ? 0.28 : 0.12;
        int yellowCards = played ? Math.min(1, getPoissonRandom(expectedYellows)) : 0;

        // --- BUILD TOTALS MAP ---
        Map<String, Object> total = new LinkedHashMap<>();
        total.put("matches", played ? 1 : 0);
        total.put("matchesInStart", minutes >= 45 ? 1 : 0);
        total.put("matchesSubstituted", (played && minutes < 90 && redCards == 0) ? 1 : 0);
        total.put("matchesComingOff", (!played || minutes >= 90) ? 0 : 1);
        total.put("minutesOnField", minutes);
        total.put("minutesTagged", minutes);

        total.put("goals", goals);
        total.put("assists", assists);
        total.put("shots", shots);
        total.put("headShots", played ? randomInt(0, Math.max(0, shots / 3)) : 0);
        total.put("yellowCards", yellowCards);
        total.put("redCards", redCards);
        total.put("directRedCards", redCards);
        total.put("penalties", penalties);
        total.put("linkupPlays", succLinkup + (played ? randomInt(0, 2) : 0));

        total.put("duels", duels);
        total.put("duelsWon", duelsWon);
        total.put("defensiveDuels", Math.max(defDuelsWon, (int) Math.round(defDuelsWon * 1.5)));
        total.put("defensiveDuelsWon", defDuelsWon);
        total.put("offensiveDuels", Math.max(0, duels - (int) Math.round(defDuelsWon * 1.5)));
        total.put("offensiveDuelsWon", Math.max(0, duelsWon - defDuelsWon));
        total.put("aerialDuels", aerialDuelsWon + (played ? randomInt(1, 4) : 0));
        total.put("aerialDuelsWon", aerialDuelsWon);

        total.put("fouls", played ? getPoissonRandom(1.4 * defMod) : 0);
        total.put("passes", passes);
        total.put("successfulPasses", succPasses);
        total.put("smartPasses", smartPasses);
        total.put("successfulSmartPasses", (int) Math.round(smartPasses * randomDouble(0.50, 0.78)));
        total.put("passesToFinalThird", succProgPasses + (played ? randomInt(1, 5) : 0));
        total.put("successfulPassesToFinalThird", succProgPasses);
        total.put("crosses", succCrosses + (played ? randomInt(1, 5) : 0));
        total.put("successfulCrosses", succCrosses);
        total.put("forwardPasses", (int) Math.round(passes * 0.30));
        total.put("successfulForwardPasses", (int) Math.round(succPasses * 0.30));
        total.put("backPasses", (int) Math.round(passes * 0.20));
        total.put("successfulBackPasses", (int) Math.round(succPasses * 0.22));
        total.put("throughPasses", keyPasses);
        total.put("successfulThroughPasses", keyPasses);
        total.put("keyPasses", keyPasses);
        total.put("successfulKeyPasses", keyPasses);
        total.put("verticalPasses", (int) Math.round(passes * 0.30));
        total.put("successfulVerticalPasses", (int) Math.round(succPasses * 0.30));
        total.put("longPasses", played ? randomInt(2, 14) : 0);
        total.put("successfulLongPasses", played ? randomInt(1, 8) : 0);

        total.put("dribbles", succDribbles + (played ? randomInt(1, 5) : 0));
        total.put("successfulDribbles", succDribbles);
        total.put("interceptions", interceptions);
        total.put("defensiveActions", defDuelsWon + interceptions + (played ? randomInt(0, 6) : 0));
        total.put("successfulDefensiveAction", defDuelsWon + interceptions);
        total.put("attackingActions", goals + shots + succCrosses);
        total.put("successfulAttackingActions", goals + shotsOnTarget);

        total.put("freeKicks", 0);
        total.put("freeKicksOnTarget", 0);
        total.put("directFreeKicks", 0);
        total.put("directFreeKicksOnTarget", 0);
        total.put("corners", 0);
        total.put("successfulPenalties", penalties);
        total.put("successfulLinkupPlays", succLinkup);
        total.put("accelerations", accelerations);
        total.put("pressingDuels", played ? randomInt(1, 8) : 0);
        total.put("pressingDuelsWon", played ? randomInt(0, 5) : 0);
        total.put("looseBallDuels", played ? randomInt(1, 6) : 0);
        total.put("looseBallDuelsWon", played ? randomInt(0, 4) : 0);
        total.put("missedBalls", 0);
        total.put("shotAssists", keyPasses);
        total.put("shotOnTargetAssists", assists);
        total.put("recoveries", recoveries);
        total.put("opponentHalfRecoveries", oppHalfRec);
        total.put("dangerousOpponentHalfRecoveries", (int) Math.round(oppHalfRec * randomDouble(0.15, 0.35)));

        int losses = played ? scaleInt(randomGaussianInt(9, 4, 2, 20), 1.0, 1.0, 1.0) : 0;
        total.put("losses", losses);
        total.put("ownHalfLosses", (int) Math.round(losses * randomDouble(0.18, 0.45)));
        total.put("dangerousOwnHalfLosses", played && random.nextDouble() < 0.35 ? randomInt(0, 3) : 0);

        total.put("xgShot", Math.round(xgShot * 100.0) / 100.0);
        total.put("xgAssist", Math.round(xgAssist * 100.0) / 100.0);
        total.put("xgSave", posCode.equals("gk") ? Math.round(randomDouble(0.3, 2.2) * 100.0) / 100.0 : 0.0);

        total.put("receivedPass", receivedPass);
        total.put("touchInBox", touchInBox);
        total.put("progressiveRun", progRun);
        total.put("offsides", (posCode.equals("cf") || posCode.equals("lw") || posCode.equals("rw")) ? getPoissonRandom(1.0) : 0);
        total.put("clearances", clearances);
        total.put("secondAssists", 0);
        total.put("thirdAssists", 0);
        total.put("shotsBlocked", shotsBlocked);
        total.put("foulsSuffered", foulsSuffered);
        total.put("progressivePasses", succProgPasses + (played ? randomInt(1, 5) : 0));
        total.put("counterpressingRecoveries", (int) Math.round(oppHalfRec * randomDouble(0.35, 0.65)));
        total.put("slidingTackles", played ? getPoissonRandom(1.2) : 0);
        total.put("goalKicks", posCode.equals("gk") ? randomGaussianInt(9, 3, 3, 18) : 0);
        total.put("dribblesAgainst", played ? randomInt(1, 7) : 0);
        total.put("dribblesAgainstWon", played ? randomInt(0, 3) : 0);
        total.put("goalKicksShort", 0);
        total.put("goalKicksLong", 0);
        total.put("shotsOnTarget", shotsOnTarget);
        total.put("successfulProgressivePasses", succProgPasses);
        total.put("successfulSlidingTackles", 0);
        total.put("successfulGoalKicks", 0);
        total.put("fieldAerialDuels", total.get("aerialDuels"));
        total.put("fieldAerialDuelsWon", total.get("aerialDuelsWon"));

        total.put("gkCleanSheets", 0);
        total.put("gkConcededGoals", 0);
        total.put("gkShotsAgainst", 0);
        total.put("gkExits", 0);
        total.put("gkSuccessfulExits", 0);
        total.put("gkAerialDuels", 0);
        total.put("gkAerialDuelsWon", 0);
        total.put("gkSaves", 0);

        total.put("newDuelsWon", duelsWon);
        total.put("newDefensiveDuelsWon", defDuelsWon);
        total.put("newOffensiveDuelsWon", Math.max(0, duelsWon - defDuelsWon));
        total.put("newSuccessfulDribbles", succDribbles);
        total.put("lateralPasses", lateralPasses);
        total.put("successfulLateralPasses", lateralPasses > 0 ? (int) Math.round(lateralPasses * randomDouble(0.82, 0.97)) : 0);

        Map<String, Object> average = new LinkedHashMap<>();
        Map<String, Object> percent = new LinkedHashMap<>();

        Map<String, Object> playerMap = new LinkedHashMap<>();
        playerMap.put("playerId", playerId);
        playerMap.put("matchId", matchId);
        playerMap.put("competitionId", 719);
        playerMap.put("seasonId", 191642);
        playerMap.put("roundId", 4435361);
        playerMap.put("positions", positions);
        playerMap.put("total", total);
        playerMap.put("average", average);
        playerMap.put("percent", percent);

        return playerMap;
    }
}