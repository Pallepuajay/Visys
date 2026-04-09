package com.ats.resume.controller;

import com.ats.resume.dto.AtsScoreResponse;
import com.ats.resume.entity.JobDescription;
import com.ats.resume.repository.JobDescriptionRepository;
import com.ats.resume.service.AiScoringService;
import com.ats.resume.service.DocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/ats")
@CrossOrigin(origins = "*") // Allows the Vite React app to connect
@RequiredArgsConstructor
public class AtsController {

    private final JobDescriptionRepository jdRepository;
    private final DocumentService documentService;
    private final AiScoringService aiScoringService;

    @GetMapping("/jds")
    public List<JobDescription> getAllJobDescriptions() {
        return jdRepository.findAll();
    }

    @PostMapping("/analyze")
    public ResponseEntity<AtsScoreResponse> analyzeResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam("jdId") Long jdId) {
        
        try {
            // Find JD
            JobDescription jd = jdRepository.findById(jdId)
                    .orElseThrow(() -> new RuntimeException("Job Description not found"));

            // Parse Document
            String resumeText = documentService.extractText(file);

            // Score with AI Simulation mapping
            AtsScoreResponse response = aiScoringService.evaluateResume(resumeText, jd);

            return ResponseEntity.ok(response);
            
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }

    @PostMapping("/analyze-text")
    public ResponseEntity<AtsScoreResponse> analyzeText(
            @RequestBody String resumeText,
            @RequestParam("jdId") Long jdId) {
        try {
            JobDescription jd = jdRepository.findById(jdId)
                    .orElseThrow(() -> new RuntimeException("Job Description not found"));

            AtsScoreResponse response = aiScoringService.evaluateResume(resumeText, jd);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }
}
