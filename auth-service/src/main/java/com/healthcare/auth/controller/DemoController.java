package com.healthcare.auth.controller;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class DemoController {

    @GetMapping("/click")
    public String click() {
        return "Its working - JWT is valid!";
    }
}
