use std::{
    env,
    error::Error,
    fs,
    io,
    io::ErrorKind,
    path::{Path, PathBuf},
    str::FromStr,
};

use ark_bn254::{Bn254, Fq, Fq2, Fr, G1Affine, G2Affine};
use ark_groth16::{prepare_verifying_key, Groth16, Proof, VerifyingKey};
use ark_snark::SNARK;
use ark_serialize::CanonicalSerialize;
use ark_ff::PrimeField;
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize)]
struct SnarkJsVerificationKey {
    protocol: String,
    curve: String,
    #[serde(rename = "nPublic")]
    n_public: u64,
    vk_alpha_1: Vec<String>,
    vk_beta_2: Vec<Vec<String>>,
    vk_gamma_2: Vec<Vec<String>>,
    vk_delta_2: Vec<Vec<String>>,
    #[serde(rename = "IC")]
    ic: Vec<Vec<String>>,
}

#[derive(Debug, Deserialize)]
struct SnarkJsProof {
    pi_a: Vec<String>,
    pi_b: Vec<Vec<String>>,
    pi_c: Vec<String>,
}

#[derive(Debug, Serialize)]
struct ConverterOutput {
    vk_hex: String,
    vk_length: usize,
    prepared_vk: PreparedVkOutput,
    prepared_vk_lengths: PreparedVkLengths,
    verification: VerificationOutput,
    moveArgs: PreparedVkOutput,
    swap_snarkjs_g2_coords: bool,
}

#[derive(Debug, Serialize, Clone)]
struct PreparedVkOutput {
    vk_gamma_abc_g1_bytes: String,
    alpha_g1_beta_g2_bytes: String,
    gamma_g2_neg_pc_bytes: String,
    delta_g2_neg_pc_bytes: String,
}

#[derive(Debug, Serialize)]
struct PreparedVkLengths {
    vk_gamma_abc_g1_bytes: usize,
    alpha_g1_beta_g2_bytes: usize,
    gamma_g2_neg_pc_bytes: usize,
    delta_g2_neg_pc_bytes: usize,
}

#[derive(Debug, Serialize)]
struct VerificationOutput {
    proof_checked: bool,
    verified: Option<bool>,
}

fn boxed_error(message: impl Into<String>) -> Box<dyn Error> {
    Box::new(io::Error::new(ErrorKind::InvalidData, message.into()))
}

fn parse_g1(coords: &[String]) -> Result<G1Affine, Box<dyn Error>> {
    if coords.len() < 2 {
        return Err(boxed_error("invalid G1 point: expected at least 2 coordinates"));
    }

    let x = Fq::from_str(&coords[0])
        .map_err(|_| boxed_error(format!("invalid G1 x coordinate '{}'", coords[0])))?;
    let y = Fq::from_str(&coords[1])
        .map_err(|_| boxed_error(format!("invalid G1 y coordinate '{}'", coords[1])))?;

    Ok(G1Affine::new_unchecked(x, y))
}

fn parse_g2(coords: &[Vec<String>], swap_fq2_coords: bool) -> Result<G2Affine, Box<dyn Error>> {
    if coords.len() < 2 || coords[0].len() < 2 || coords[1].len() < 2 {
        return Err(boxed_error("invalid G2 point: expected [[x0,x1],[y0,y1],...]"));
    }

    let (x0, x1) = if swap_fq2_coords {
        (&coords[0][1], &coords[0][0])
    } else {
        (&coords[0][0], &coords[0][1])
    };
    let (y0, y1) = if swap_fq2_coords {
        (&coords[1][1], &coords[1][0])
    } else {
        (&coords[1][0], &coords[1][1])
    };

    let x = Fq2::new(
        Fq::from_str(x0)
            .map_err(|_| boxed_error(format!("invalid G2 x.c0 coordinate '{}'", x0)))?,
        Fq::from_str(x1)
            .map_err(|_| boxed_error(format!("invalid G2 x.c1 coordinate '{}'", x1)))?,
    );
    let y = Fq2::new(
        Fq::from_str(y0)
            .map_err(|_| boxed_error(format!("invalid G2 y.c0 coordinate '{}'", y0)))?,
        Fq::from_str(y1)
            .map_err(|_| boxed_error(format!("invalid G2 y.c1 coordinate '{}'", y1)))?,
    );

    Ok(G2Affine::new_unchecked(x, y))
}

fn to_hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(2 + bytes.len() * 2);
    out.push_str("0x");
    for byte in bytes {
        out.push_str(&format!("{byte:02x}"));
    }
    out
}

fn serialize_compressed<T: CanonicalSerialize>(value: &T) -> Result<Vec<u8>, Box<dyn Error>> {
    let mut bytes = Vec::new();
    value
        .serialize_compressed(&mut bytes)
        .map_err(|err| boxed_error(format!("serialization failed: {err:?}")))?;
    Ok(bytes)
}

fn build_vk(
    vk: &SnarkJsVerificationKey,
    swap_fq2_coords: bool,
) -> Result<VerifyingKey<Bn254>, Box<dyn Error>> {
    Ok(VerifyingKey {
        alpha_g1: parse_g1(&vk.vk_alpha_1)?,
        beta_g2: parse_g2(&vk.vk_beta_2, swap_fq2_coords)?,
        gamma_g2: parse_g2(&vk.vk_gamma_2, swap_fq2_coords)?,
        delta_g2: parse_g2(&vk.vk_delta_2, swap_fq2_coords)?,
        gamma_abc_g1: vk
            .ic
            .iter()
            .map(|point| parse_g1(point))
            .collect::<Result<Vec<_>, _>>()?,
    })
}

fn build_proof(proof: &SnarkJsProof, swap_fq2_coords: bool) -> Result<Proof<Bn254>, Box<dyn Error>> {
    Ok(Proof {
        a: parse_g1(&proof.pi_a)?,
        b: parse_g2(&proof.pi_b, swap_fq2_coords)?,
        c: parse_g1(&proof.pi_c)?,
    })
}

fn build_public_inputs(public_inputs: &[String]) -> Result<Vec<Fr>, Box<dyn Error>> {
    public_inputs
        .iter()
        .map(|value| {
            if value.starts_with("0x") {
                let hex = &value[2..];
                let normalized = if hex.len() % 2 == 0 {
                    hex.to_string()
                } else {
                    format!("0{hex}")
                };
                let bytes = hex::decode(&normalized)
                    .map_err(|_| boxed_error(format!("invalid public input '{}'", value)))?;
                Ok(Fr::from_be_bytes_mod_order(&bytes))
            } else {
                Fr::from_str(value)
                    .map_err(|_| boxed_error(format!("invalid public input '{}'", value)))
            }
        })
        .collect()
}

fn repo_root() -> PathBuf {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    manifest_dir
        .parent()
        .and_then(Path::parent)
        .expect("tool must live under tools/<name>")
        .to_path_buf()
}

fn try_convert(
    vk: &SnarkJsVerificationKey,
    proof: Option<&SnarkJsProof>,
    public_inputs_json: Option<&[String]>,
    swap_fq2_coords: bool,
) -> Result<(VerifyingKey<Bn254>, ark_groth16::PreparedVerifyingKey<Bn254>, VerificationOutput), Box<dyn Error>> {
    let ark_vk = build_vk(vk, swap_fq2_coords)?;
    let pvk = prepare_verifying_key(&ark_vk);

    let verification = if let (Some(proof), Some(public_inputs_json)) = (proof, public_inputs_json) {
        let ark_proof = build_proof(proof, swap_fq2_coords)?;
        let public_inputs = build_public_inputs(public_inputs_json)?;

        let verified = Groth16::<Bn254>::verify_with_processed_vk(&pvk, &public_inputs, &ark_proof)
            .map_err(|err| boxed_error(format!("arkworks verification failed: {err:?}")))?;
        VerificationOutput {
            proof_checked: true,
            verified: Some(verified),
        }
    } else {
        VerificationOutput {
            proof_checked: false,
            verified: None,
        }
    };

    Ok((ark_vk, pvk, verification))
}

fn serialize_proof_hex(
    vk: &SnarkJsVerificationKey,
    proof: &SnarkJsProof,
    public_inputs_json: &[String],
) -> Result<String, Box<dyn Error>> {
    for swap_fq2_coords in [false, true] {
        let (ark_vk, _, verification) = try_convert(
            vk,
            Some(proof),
            Some(public_inputs_json),
            swap_fq2_coords,
        )?;

        if verification.verified == Some(true) {
            let ark_proof = build_proof(proof, swap_fq2_coords)?;
            let proof_bytes = serialize_compressed(&ark_proof)?;
            return Ok(to_hex(&proof_bytes));
        }

        let _ = ark_vk;
    }

    Err(boxed_error(
        "arkworks verification failed for both possible snarkjs proof coordinate orders",
    ))
}

fn run_proof_hex_mode(
    root: &Path,
    proof_path: &Path,
    public_path: &Path,
) -> Result<(), Box<dyn Error>> {
    let vk_path = root.join("zk/build/verification_key.json");
    let vk: SnarkJsVerificationKey = serde_json::from_str(&fs::read_to_string(&vk_path)?)?;
    let proof: SnarkJsProof = serde_json::from_str(&fs::read_to_string(proof_path)?)?;
    let public_inputs_json: Vec<String> =
        serde_json::from_str(&fs::read_to_string(public_path)?)?;

    let proof_hex = serialize_proof_hex(&vk, &proof, &public_inputs_json)?;
    println!("{proof_hex}");
    Ok(())
}

fn run_default_mode(root: &Path) -> Result<(), Box<dyn Error>> {
    let vk_path = root.join("zk/build/verification_key.json");
    let proof_path = root.join("zk/build/proof.json");
    let public_path = root.join("zk/build/public.json");
    let output_path = root.join("zk/build/vkey_move_args.json");

    let vk: SnarkJsVerificationKey = serde_json::from_str(&fs::read_to_string(&vk_path)?)?;

    if vk.protocol != "groth16" {
        return Err(boxed_error(format!("unsupported protocol '{}'", vk.protocol)));
    }
    if vk.curve.to_lowercase() != "bn128" {
        return Err(boxed_error(format!("unsupported curve '{}'", vk.curve)));
    }

    let proof = if proof_path.exists() {
        Some(serde_json::from_str::<SnarkJsProof>(&fs::read_to_string(&proof_path)?)?)
    } else {
        None
    };
    let public_inputs_json = if public_path.exists() {
        Some(serde_json::from_str::<Vec<String>>(&fs::read_to_string(&public_path)?)?)
    } else {
        None
    };

    let attempts = [false, true];
    let mut selected = None;
    for swap_fq2_coords in attempts {
        let result = try_convert(
            &vk,
            proof.as_ref(),
            public_inputs_json.as_deref(),
            swap_fq2_coords,
        )?;

        if !result.2.proof_checked || result.2.verified == Some(true) {
            selected = Some((result, swap_fq2_coords));
            break;
        }
    }

    let ((ark_vk, pvk, verification), swap_fq2_coords) = selected.ok_or_else(|| {
        boxed_error("arkworks verification failed for both possible snarkjs G2 coordinate orders")
    })?;

    let raw_vk_bytes = serialize_compressed(&ark_vk)?;
    let vk_gamma_abc_g1_bytes = serialize_compressed(&pvk.vk.gamma_abc_g1)?;
    let alpha_g1_beta_g2_bytes = serialize_compressed(&pvk.alpha_g1_beta_g2)?;
    let gamma_g2_neg_pc_bytes = serialize_compressed(&pvk.gamma_g2_neg_pc)?;
    let delta_g2_neg_pc_bytes = serialize_compressed(&pvk.delta_g2_neg_pc)?;

    if vk.ic.len() != (vk.n_public as usize + 1) {
        return Err(boxed_error(
            "verification_key.json IC length does not match nPublic",
        ));
    }

    let prepared_vk = PreparedVkOutput {
        vk_gamma_abc_g1_bytes: to_hex(&vk_gamma_abc_g1_bytes),
        alpha_g1_beta_g2_bytes: to_hex(&alpha_g1_beta_g2_bytes),
        gamma_g2_neg_pc_bytes: to_hex(&gamma_g2_neg_pc_bytes),
        delta_g2_neg_pc_bytes: to_hex(&delta_g2_neg_pc_bytes),
    };

    let output = ConverterOutput {
        vk_hex: to_hex(&raw_vk_bytes),
        vk_length: raw_vk_bytes.len(),
        prepared_vk_lengths: PreparedVkLengths {
            vk_gamma_abc_g1_bytes: vk_gamma_abc_g1_bytes.len(),
            alpha_g1_beta_g2_bytes: alpha_g1_beta_g2_bytes.len(),
            gamma_g2_neg_pc_bytes: gamma_g2_neg_pc_bytes.len(),
            delta_g2_neg_pc_bytes: delta_g2_neg_pc_bytes.len(),
        },
        moveArgs: prepared_vk.clone(),
        prepared_vk,
        verification,
        swap_snarkjs_g2_coords: swap_fq2_coords,
    };

    fs::write(&output_path, serde_json::to_string_pretty(&output)?)?;

    println!("Saved {}", output_path.display());
    println!("Raw VK bytes: {}", output.vk_length);
    println!(
        "Prepared VK bytes: gamma_abc={} alpha_beta={} gamma_neg={} delta_neg={}",
        output.prepared_vk_lengths.vk_gamma_abc_g1_bytes,
        output.prepared_vk_lengths.alpha_g1_beta_g2_bytes,
        output.prepared_vk_lengths.gamma_g2_neg_pc_bytes,
        output.prepared_vk_lengths.delta_g2_neg_pc_bytes
    );
    if let Some(verified) = output.verification.verified {
        println!("Arkworks verification: {verified}");
    }
    println!("Swapped snarkjs G2 coordinates: {swap_fq2_coords}");

    Ok(())
}

fn main() -> Result<(), Box<dyn Error>> {
    let root = repo_root();
    let mut args = env::args().skip(1);

    match args.next().as_deref() {
        Some("proof-hex") => {
            let proof_path = args
                .next()
                .ok_or_else(|| boxed_error("missing proof JSON path for proof-hex mode"))?;
            let public_path = args
                .next()
                .ok_or_else(|| boxed_error("missing public JSON path for proof-hex mode"))?;
            run_proof_hex_mode(&root, Path::new(&proof_path), Path::new(&public_path))
        }
        Some(other) => Err(boxed_error(format!("unknown subcommand '{other}'"))),
        None => run_default_mode(&root),
    }
}
