package com.doomscroll.backend.services;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DifficultyServiceTest {

    private final DifficultyService service =
            new DifficultyService();

    @Test
    void blankContentHasZeroLines() {
        assertEquals(0, service.calculateLineCount(null));
        assertEquals(0, service.calculateLineCount("  \n "));
    }

    @Test
    void ignoresEmptyLines() {
        assertEquals(3, service.calculateLineCount(
                "Первая\n\nВторая\n   \nТретья"
        ));
    }

    @Test
    void mapsLineCountsToThreeDifficultyLevels() {
        assertEquals(1, service.calculateDifficulty(lines(1)));
        assertEquals(1, service.calculateDifficulty(lines(4)));

        assertEquals(2, service.calculateDifficulty(lines(5)));
        assertEquals(2, service.calculateDifficulty(lines(6)));

        assertEquals(3, service.calculateDifficulty(lines(7)));
        assertEquals(3, service.calculateDifficulty(lines(10)));
        assertEquals(3, service.calculateDifficulty(lines(20)));
    }

    private String lines(int count) {
        return "строка\n".repeat(count);
    }
}