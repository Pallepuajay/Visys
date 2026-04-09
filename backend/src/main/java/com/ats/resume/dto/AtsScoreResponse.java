package com.ats.resume.dto;

import lombok.Data;
import lombok.Builder;
import java.util.List;

@Data
@Builder
public class AtsScoreResponse {
    private int matchPercentage;
    private List<String> matchingSkills;
    private List<String> missingSkills;
    private String extractedText;
}
