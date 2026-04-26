package mainapp.service;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.beans.factory.annotation.Value;
@Service
public class MatchDataService {
    private final RestTemplate restTemplate = new RestTemplate();
    @Value("${generator.url:http://localhost:8081/raw-stats}")
    private String generatorUrl;
    public String getProcessedStats() {
        return restTemplate.getForObject(generatorUrl, String.class);
    }
}
