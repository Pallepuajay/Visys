package com.ats.resume.service;

import com.ats.resume.dto.AtsScoreResponse;
import com.ats.resume.entity.JobDescription;
import org.springframework.stereotype.Service;
import java.util.ArrayList;
import java.util.List;

@Service
public class AiScoringService {

    // Simulating the AI behavior for now. 
    // In Phase 3, this will be replaced with an actual call to OpenAI/Local LLM.
    public AtsScoreResponse evaluateResume(String resumeText, JobDescription jd) {
        String normalizedResume = resumeText.toLowerCase();
        
        List<String> matching = new ArrayList<>();
        List<String> missing = new ArrayList<>();
        
        for (String skill : jd.getRequiredSkills()) {
            if (normalizedResume.contains(skill.toLowerCase())) {
                matching.add(skill);
            } else {
                missing.add(skill);
            }
        }
        
        int score = 0;
        if (!jd.getRequiredSkills().isEmpty()) {
            score = (int) Math.round((double) matching.size() / jd.getRequiredSkills().size() * 100);
        }
        
        return AtsScoreResponse.builder()
                .matchPercentage(score)
                .matchingSkills(matching)
                .missingSkills(missing)
                .extractedText(resumeText)
                .build();
    }
}
