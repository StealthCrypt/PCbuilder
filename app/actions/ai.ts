'use server';

import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface PCParts {
  cpu?: string;
  gpu?: string;
  ram?: string;
  motherboard?: string;
  storage?: string;
  psu?: string;
}

export async function calculateBottleneck(parts: PCParts) {
  if (!process.env.OPENAI_API_KEY) {
    return "Error: OPENAI_API_KEY is not set.";
  }

  const prompt = `
    I am building a PC with the following parts:
    CPU: ${parts.cpu || 'None'}
    GPU: ${parts.gpu || 'None'}
    RAM: ${parts.ram || 'None'}
    Motherboard: ${parts.motherboard || 'None'}
    Storage: ${parts.storage || 'None'}
    PSU: ${parts.psu || 'None'}

    Please analyze this build for potential bottlenecks, compatibility issues, and estimated performance.
    Provide a summary in a concise format.
  `;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5-nano",
      messages: [{ role: "user", content: prompt }],
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("OpenAI Error:", error);
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((error as any)?.status === 429) {
      return "Error: OpenAI API quota exceeded. Please check your billing details.\n\n(Mock Response for Demo):\nBased on the selected parts, this build appears to be well-balanced. The CPU and GPU are compatible, and the PSU provides sufficient wattage. No significant bottlenecks detected.";
    }

    return "Error calculating bottleneck. Please try again.";
  }
}

export async function askAboutBuild(question: string, parts: PCParts) {
  if (!process.env.OPENAI_API_KEY) {
    return "Error: OPENAI_API_KEY is not set.";
  }

  const systemPrompt = `You are a helpful PC building assistant. The user is building a PC with these parts:
    CPU: ${parts.cpu || 'Not selected'}
    GPU: ${parts.gpu || 'Not selected'}
    RAM: ${parts.ram || 'Not selected'}
    Motherboard: ${parts.motherboard || 'Not selected'}
    Storage: ${parts.storage || 'Not selected'}
    PSU: ${parts.psu || 'Not selected'}
    
    Answer their questions about the build, compatibility, performance, upgrades, or any PC-related topic.
    Be concise but helpful.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: question }
      ],
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("OpenAI Error:", error);
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((error as any)?.status === 429) {
      return "Error: OpenAI API quota exceeded. Please check your billing details.";
    }

    return "Error getting response. Please try again.";
  }
}
