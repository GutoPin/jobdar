import { describe, expect, it } from "vitest";
import { extractStack, TECH_NAMES } from "../../src/extract/stack";

describe("extractStack", () => {
  it("resolves aliases to one canonical name", () => {
    expect(extractStack("We run everything on k8s")).toEqual(["Kubernetes"]);
    expect(extractStack("You read Python and TS")).toEqual([
      "Python",
      "TypeScript",
    ]);
    expect(extractStack("Postgres, postgresql and PostgreSQL")).toEqual([
      "PostgreSQL",
    ]);
    expect(extractStack("NodeJS, node.js or Node")).toEqual(["Node.js"]);
    expect(extractStack("Docker Compose and docker-compose")).toEqual([
      "Docker",
    ]);
    expect(extractStack("Java (Spring Boot)")).toEqual(["Java", "Spring"]);
  });

  it("does not find Go inside or next to ordinary words", () => {
    expect(extractStack("We are looking for good engineers")).toEqual([]);
    expect(extractStack("Go to our careers page to apply")).toEqual([]);
    expect(extractStack("Own our go-to-market tooling")).toEqual([]);
    expect(extractStack("Go-to-market engineer")).toEqual([]);
    expect(extractStack("ready to go live next month")).toEqual([]);
  });

  it("finds Go when it is the language", () => {
    expect(extractStack("We use Go and Rust")).toEqual(["Go", "Rust"]);
    expect(extractStack("Stack: Rust, Go, PostgreSQL.")).toEqual([
      "Rust",
      "Go",
      "PostgreSQL",
    ]);
    expect(extractStack("backend in Golang")).toEqual(["Go"]);
    expect(extractStack("python, go, rust")).toEqual(["Python", "Go", "Rust"]);
  });

  it("keeps names that contain each other apart", () => {
    expect(extractStack("JavaScript developer")).toEqual(["JavaScript"]);
    expect(extractStack("Java and JavaScript")).toEqual(["Java", "JavaScript"]);
    expect(extractStack("React Native app")).toEqual(["React Native"]);
    expect(extractStack("MySQL and NoSQL stores")).toEqual(["MySQL"]);
    expect(extractStack("Git/GitLab and GitHub Actions")).toEqual([
      "Git",
      "GitLab",
      "GitHub Actions",
    ]);
    expect(extractStack("Swift, SwiftUI, UIKit")).toEqual([
      "Swift",
      "SwiftUI",
      "UIKit",
    ]);
  });

  it("handles names with symbols", () => {
    expect(extractStack("C++ and C# services")).toEqual(["C++", "C#"]);
    expect(extractStack("embedded work in C, C++ or Rust")).toEqual([
      "C",
      "C++",
      "Rust",
    ]);
    expect(extractStack("ASP.NET and .NET Core")).toEqual([".NET"]);
    expect(extractStack("write to jobs at example.net")).toEqual([]);
    expect(extractStack("Objective-C and F#")).toEqual(["Objective-C", "F#"]);
  });

  it("only accepts one-letter and ambiguous names inside a list", () => {
    expect(extractStack("Python, R, and SQL")).toEqual(["Python", "R", "SQL"]);
    expect(extractStack("our R&D team")).toEqual([]);
    expect(extractStack("Rails, Django, Phoenix, TypeScript")).toEqual([
      "Rails",
      "Django",
      "Phoenix",
      "TypeScript",
    ]);
    expect(extractStack("Acme | Phoenix, AZ | ONSITE")).toEqual([]);
    expect(extractStack("Spring 2027 internship")).toEqual([]);
    expect(extractStack("Stack is Django + React/Next.")).toEqual([
      "Django",
      "React",
      "Next.js",
    ]);
  });

  it("ignores everyday words that are also product names", () => {
    expect(extractStack("you react quickly to incidents")).toEqual([]);
    expect(extractStack("a swift response and express shipping")).toEqual([]);
    expect(extractStack("the next step is a call")).toEqual([]);
    expect(extractStack("TS/SCI clearance required")).toEqual([]);
    expect(extractStack("Excellent communication skills")).toEqual([]);
    expect(extractStack("each node in the cluster")).toEqual([]);
  });

  it("ignores links and email addresses", () => {
    expect(
      extractStack("Apply at https://jobs.example.com/rust/python-team"),
    ).toEqual([]);
    expect(extractStack("Write to python@example.com")).toEqual([]);
  });

  it("returns each technology once, in order of first appearance", () => {
    expect(
      extractStack("React on the front, Django behind it. More React later."),
    ).toEqual(["React", "Django"]);
  });

  it("knows about 150 technologies, each under one name", () => {
    expect(TECH_NAMES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(TECH_NAMES).size).toBe(TECH_NAMES.length);
  });
});

describe("extractStack edges", () => {
  it("does not join separate letters into a name", () => {
    expect(extractStack("J S Bach and a w s")).toEqual([]);
  });

  it("finds each technology of a slash-separated group", () => {
    expect(extractStack("React/TypeScript, Node/React/Vite")).toEqual([
      "React",
      "TypeScript",
      "Node.js",
      "Vite",
    ]);
    expect(extractStack("PyTorch/TensorFlow/JAX")).toEqual([
      "PyTorch",
      "TensorFlow",
      "JAX",
    ]);
  });
});
