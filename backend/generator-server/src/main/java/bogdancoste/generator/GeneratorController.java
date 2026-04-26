package bogdancoste.generator;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class GeneratorController {

    @GetMapping("/raw-stats")
    public String getRawStats() {
        return WyscoutMockGenerator.generateMockJson();
    }
}