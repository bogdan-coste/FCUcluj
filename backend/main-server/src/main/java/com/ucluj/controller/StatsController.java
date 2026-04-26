package com.ucluj.controller; // Verifică dacă acest pachet e corect conform folderelor tale!

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;
import org.springframework.beans.factory.annotation.Value;
import lombok.RequiredArgsConstructor;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class StatsController {

    private final RestTemplate restTemplate;

    @Value("${GENERATOR_URL}")
    private String generatorUrl;

    @GetMapping("/match-stats")
    public Map<String, Object> getMatchStats() {
        return restTemplate.getForObject(generatorUrl, Map.class);
    }
}