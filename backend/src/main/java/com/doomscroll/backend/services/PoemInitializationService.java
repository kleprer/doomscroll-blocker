package com.doomscroll.backend.services;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import tools.jackson.databind.ObjectMapper;

import com.doomscroll.backend.models.PoemFragment;
import com.doomscroll.backend.repositories.PoemFragmentRepository;

@Service
public class PoemInitializationService {

    private final PoemFragmentRepository repository;
    private final DifficultyService difficultyService;
    private final ObjectMapper objectMapper;

    public PoemInitializationService(
            PoemFragmentRepository repository,
            DifficultyService difficultyService,
            ObjectMapper objectMapper
    ) {
        this.repository = repository;
        this.difficultyService = difficultyService;
        this.objectMapper = objectMapper;
    }

    public void initializePoems() throws Exception {

        if (repository.count() > 0) {
            return;
        }

        ClassPathResource resource =
                new ClassPathResource("seed/poems.json");

        try (InputStream input = resource.getInputStream()) {

            PoemSeed[] seeds = objectMapper.readValue(
                    input,
                    PoemSeed[].class
            );

            List<PoemFragment> poems = new ArrayList<>();
            int[] counts = new int[3];

            for (PoemSeed seed : seeds) {

                if (seed.content() == null ||
                        seed.content().isBlank()) {
                    throw new IllegalStateException(
                            "Poem content is empty"
                    );
                }

                int difficulty =
                        difficultyService.calculateDifficulty(
                                seed.content()
                        );

                counts[difficulty - 1]++;

                poems.add(new PoemFragment(
                        seed.author(),
                        seed.title(),
                        seed.content(),
                        seed.source()
                ));
            }

            if (counts[0] != 10 ||
                    counts[1] != 10 ||
                    counts[2] != 10) {

                throw new IllegalStateException(
                        "Expected 10 poems per difficulty level"
                );
            }

            repository.saveAll(poems);
        }
    }

    public record PoemSeed(
            String author,
            String title,
            String content,
            String source
    ) {}
}